package com.app.prescription.service;

import com.app.prescription.model.Medication;
import com.app.prescription.repository.MedicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MedicationService {
    private final MedicationRepository medicationRepository;
    private final FileStorageService fileStorageService;

    public Medication findById(Long id) {
        return medicationRepository.findById(id).orElse(null);
    }

    public List<Medication> findAll() {
        return medicationRepository.findAll();
    }

    public Medication save(Medication medication) {
        return medicationRepository.save(medication);
    }

    public Medication findByName(String name) {
        return medicationRepository.findByNameIgnoreCase(name).orElse(null);
    }

    public boolean existsByName(String name) {
        return medicationRepository.findByNameIgnoreCase(name).isPresent();
    }

    public List<Medication> searchMedications(String query) {
        return medicationRepository.findTop10ByNameContainingIgnoreCase(query);
    }

    public FileStorageService getFileStorageService() {
        return fileStorageService;
    }

}
