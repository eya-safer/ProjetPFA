package com.app.prescription.service;

import com.app.prescription.dto.PrescriptionResponse;
import com.app.prescription.dto.PrescriptionResponse.MedicineDto;
import com.app.prescription.model.Prescription;
import com.app.prescription.model.User;
import com.app.prescription.model.UserStock;
import com.app.prescription.repository.PrescriptionRepository;
import com.app.prescription.repository.UserRepository;
import com.app.prescription.repository.UserStockRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
public class AiPrescriptionService {

    private final RestTemplate restTemplate;
    private final UserStockRepository userStockRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${ai.model.url:http://localhost:8000/predict}")
    private String aiUrl;

    public AiPrescriptionService(
            UserStockRepository userStockRepository,
            PrescriptionRepository prescriptionRepository,
            UserRepository userRepository,
            FileStorageService fileStorageService) {
        this.userStockRepository = userStockRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(30000);
        factory.setReadTimeout(120000);
        this.restTemplate = new RestTemplate(factory);
    }

    public PrescriptionResponse analyze(MultipartFile file, Long userId) {

        // ─── 1. Préparer la requête multipart vers FastAPI ───────────────────
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        try {
            ByteArrayResource resource = new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename() != null
                            ? file.getOriginalFilename()
                            : "prescription.jpg";
                }
            };
            body.add("file", resource);
        } catch (IOException e) {
            throw new RuntimeException("Erreur de lecture du fichier image", e);
        }

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        // ─── 2. Appeler FastAPI et récupérer le JSON brut ────────────────────
        // L'AI retourne un tableau JSON [] directement, pas un objet {}
        String rawJson;
        try {
            rawJson = restTemplate.postForObject(aiUrl, requestEntity, String.class);
            System.out.println("AI Service Response: " + rawJson);
        } catch (Exception e) {
            System.err.println("Error calling AI service at " + aiUrl + " : " + e.getMessage());
            throw new RuntimeException(
                    "Le modèle IA n'est pas accessible. Veuillez réessayer plus tard. Détail : " + e.getMessage(), e);
        }

        // ─── 3. Parser le tableau JSON → List<MedicineDto> ──────────────────
        List<MedicineDto> medicines;
        try {
            medicines = objectMapper.readValue(
                    rawJson,
                    objectMapper.getTypeFactory()
                            .constructCollectionType(List.class, MedicineDto.class));
        } catch (Exception e) {
            throw new RuntimeException(
                    "Impossible de parser la réponse de l'IA. Réponse brute : " + rawJson, e);
        }

        // ─── 4. Enrichir chaque médicament avec les infos de stock ──────────
        for (MedicineDto medicine : medicines) {

            // Chercher toutes les entrées de stock correspondant au nom du médicament
            String searchName = medicine.getName();
            List<UserStock> stocks = userStockRepository
                    .findByUserIdAndMedicationNameContainingIgnoreCase(userId, searchName);

            // Si aucun stock n'est trouvé, on tente une recherche plus large avec le premier mot
            if (stocks.isEmpty() && searchName != null && searchName.contains(" ")) {
                String firstWord = searchName.split(" ")[0];
                if (firstWord.length() > 2) {
                    stocks = userStockRepository.findByUserIdAndMedicationNameContainingIgnoreCase(userId, firstWord);
                }
            }

            // Additionner les quantités de toutes les entrées trouvées
            int totalEnStock = stocks.stream()
                    .mapToInt(UserStock::getQuantity)
                    .sum();

            medicine.setQuantiteEnStock(totalEnStock);
            medicine.setInStock(totalEnStock > 0);

            // Calculer la quantité manquante seulement si dose + durée connues
            if (medicine.getFrequenceParJour() != null && medicine.getNombreDeJours() != null) {

                int totalNecessaire = medicine.getFrequenceParJour() * medicine.getNombreDeJours();
                int manquante = Math.max(0, totalNecessaire - totalEnStock);
                medicine.setQuantiteManquante(manquante);

                if (totalEnStock == 0) {
                    medicine.setStockStatus("OUT_OF_STOCK");       // rien en stock
                } else if (manquante > 0) {
                    medicine.setStockStatus("PARTIAL");             // stock insuffisant
                } else {
                    medicine.setStockStatus("IN_STOCK");            // stock suffisant
                }

            } else {
                // Dose non précisée sur l'ordonnance → on indique juste présence/absence
                medicine.setQuantiteManquante(null);
                medicine.setStockStatus(totalEnStock > 0 ? "IN_STOCK" : "OUT_OF_STOCK");
            }
        }

        // ─── 5. Sauvegarder l'image + créer l'enregistrement Prescription ──
        String imageFilename = null;
        try {
            imageFilename = fileStorageService.storePrescriptionFile(file);
        } catch (Exception e) {
            System.err.println("Impossible de sauvegarder l'image de l'ordonnance : " + e.getMessage());
        }

        User user = userRepository.findById(userId).orElse(null);
        Long savedPrescriptionId = null;
        if (user != null) {
            Prescription prescription = new Prescription();
            prescription.setUser(user);
            prescription.setImageUrl(imageFilename);
            try {
                prescription.setMedicinesJson(objectMapper.writeValueAsString(medicines));
            } catch (Exception e) {
                System.err.println("Erreur lors de la sérialisation des médicaments : " + e.getMessage());
            }
            Prescription saved = prescriptionRepository.save(prescription);
            savedPrescriptionId = saved.getId();
            System.out.println("Prescription sauvegardée (id=" + savedPrescriptionId + ") image=" + imageFilename);
        }

        // ─── 6. Construire et retourner la réponse finale ───────────────────
        if (medicines == null || medicines.isEmpty()) {
            System.out.println("Aucun médicament détecté par l'IA.");
        } else {
            System.out.println("Médicaments détectés : " + medicines.size());
        }

        PrescriptionResponse response = new PrescriptionResponse();
        response.setMedicines(medicines);
        response.setPrescriptionId(savedPrescriptionId);
        response.setImageUrl(imageFilename);
        return response;
    }
}
