package com.app.prescription.service;

import com.app.prescription.model.Prescription;
import com.app.prescription.repository.PrescriptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PrescriptionService {
    private final PrescriptionRepository prescriptionRepository;
    private final FileStorageService fileStorageService;

    public List<Prescription> findByUserId(Long userId) {
        return prescriptionRepository.findByUserId(userId);
    }

    public Prescription save(Prescription prescription) {
        return prescriptionRepository.save(prescription);
    }

    @Transactional
    public void deleteById(Long id) {
        prescriptionRepository.findById(id).ifPresent(prescription -> {
            if (prescription.getImageUrl() != null) {
                fileStorageService.deletePrescriptionFile(prescription.getImageUrl());
            }
            prescriptionRepository.delete(prescription);
        });
    }

    @Transactional
    @Scheduled(cron = "0 0 0 * * ?") // Runs every day at midnight
    public void deleteOldPrescriptions() {
        LocalDateTime oneYearAgo = LocalDateTime.now().minusYears(1);
        List<Prescription> oldPrescriptions = prescriptionRepository.findAll().stream()
                .filter(p -> p.getScanDate().isBefore(oneYearAgo))
                .toList();
        
        for (Prescription p : oldPrescriptions) {
            if (p.getImageUrl() != null) {
                fileStorageService.deletePrescriptionFile(p.getImageUrl());
            }
            prescriptionRepository.delete(p);
        }
    }
}
