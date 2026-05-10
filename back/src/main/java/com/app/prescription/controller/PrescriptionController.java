package com.app.prescription.controller;

import com.app.prescription.model.Prescription;
import com.app.prescription.service.PrescriptionService;
import com.app.prescription.service.AiPrescriptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import com.app.prescription.dto.PrescriptionResponse;

@RestController
@RequestMapping("/api/prescriptions")
@RequiredArgsConstructor
public class PrescriptionController {
    private final PrescriptionService prescriptionService;
    private final AiPrescriptionService aiPrescriptionService;

    @GetMapping("/history/{userId}")
    public ResponseEntity<List<Prescription>> getHistory(@PathVariable Long userId) {
        return ResponseEntity.ok(prescriptionService.findByUserId(userId));
    }

    @PostMapping
    public ResponseEntity<Prescription> createPrescription(@RequestBody Prescription prescription) {
        return ResponseEntity.ok(prescriptionService.save(prescription));
    }

    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> analyzePrescription(
            @RequestParam("file") MultipartFile file,
            @RequestParam("userId") Long userId) {
        System.out.println("=====================================================");
        System.out.println(">>> [BACKEND] REQUÊTE '/analyze' REÇUE !");
        System.out.println(">>> User ID: " + userId);
        System.out.println(">>> Fichier reçu: " + file.getOriginalFilename() + " (" + file.getSize() + " bytes)");
        System.out.println("=====================================================");
        
        try {
            return ResponseEntity.ok(aiPrescriptionService.analyze(file, userId));
        } catch (Exception e) {
            String message = e.getMessage() != null ? e.getMessage() : "Erreur inconnue";
            System.err.println(">>> [BACKEND] Erreur analyze prescription: " + message);
            e.printStackTrace();
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", message));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePrescription(@PathVariable Long id) {
        prescriptionService.deleteById(id);
        return ResponseEntity.ok().build();
    }
}