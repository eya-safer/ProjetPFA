package com.app.prescription.service;

import com.app.prescription.model.UserStock;
import com.app.prescription.repository.UserStockRepository;
import org.springframework.web.multipart.MultipartFile;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;

import com.app.prescription.model.Medication;
import com.app.prescription.model.User;
import com.app.prescription.repository.UserRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserStockService {
    private final UserStockRepository userStockRepository;
    private final MedicationService medicationService;
    private final UserRepository userRepository;

    public List<UserStock> findByUserId(Long userId) {
        return userStockRepository.findByUserId(userId);
    }

    public UserStock save(UserStock userStock) {
        return userStockRepository.save(userStock);
    }

    @Transactional
    public void deleteById(Long id) {
        userStockRepository.findById(id).ifPresent(stock -> {
            if (stock.getImage() != null && !stock.getImage().isEmpty()) {
                medicationService.getFileStorageService().deleteFile(stock.getImage());
            }
            userStockRepository.deleteById(id);
        });
    }

    @Transactional
    @Scheduled(cron = "0 0 0 * * ?") // Runs every day at midnight
    public void deleteExpiredStock() {
        List<UserStock> expiredStocks = userStockRepository.findByExpiryDateBefore(LocalDate.now());
        for (UserStock stock : expiredStocks) {
            if (stock.getImage() != null && !stock.getImage().isEmpty()) {
                medicationService.getFileStorageService().deleteFile(stock.getImage());
            }
        }
        userStockRepository.deleteAll(expiredStocks);
    }

    @Transactional
    public UserStock addMedicationToStock(Long userId, Medication medication, int quantity, LocalDate expiryDate) {
        // 1. Find or create medication
        Medication existingMed = medicationService.findByName(medication.getName());

        if (existingMed == null) {
            existingMed = medicationService.save(medication);
        }

        // 2. Find existing stock entry (user + medication + expiry)
        Optional<UserStock> existingStock = userStockRepository.findByUserIdAndMedicationIdAndExpiryDate(
                userId, existingMed.getId(), expiryDate
        );

        if (existingStock.isPresent()) {
            // UPDATE quantity
            UserStock stock = existingStock.get();
            stock.setQuantity(stock.getQuantity() + quantity);
            stock.setLastUpdated(LocalDateTime.now());
            return userStockRepository.save(stock);
        }

        // 3. CREATE new stock entry
        UserStock newStock = new UserStock();
        newStock.setUser(userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found")));

        newStock.setMedication(existingMed);
        newStock.setQuantity(quantity);
        newStock.setExpiryDate(expiryDate);
        newStock.setLastUpdated(LocalDateTime.now());

        return userStockRepository.save(newStock);
    }

    @Transactional
    public UserStock addManualStock(Long userId, Long medicationId, Integer quantity, LocalDate expiryDate, MultipartFile imageFile) {
        UserStock stock = new UserStock();
        stock.setUser(userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found")));
        
        Medication med = medicationService.findById(medicationId);
        if (med == null) throw new RuntimeException("Medication not found");
        stock.setMedication(med);

        stock.setQuantity(quantity != null ? quantity : 0);
        stock.setExpiryDate(expiryDate);
        stock.setLastUpdated(LocalDateTime.now());

        if (imageFile != null && !imageFile.isEmpty()) {
            String fileName = medicationService.getFileStorageService().storeFile(imageFile);
            stock.setImage(fileName);
        }

        return userStockRepository.save(stock);
    }

    @Transactional
    public UserStock updateStock(Long id, Integer quantity, LocalDate expiryDate, MultipartFile imageFile) {
        UserStock stock = userStockRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Stock not found"));

        if (quantity != null) stock.setQuantity(quantity);
        if (expiryDate != null) stock.setExpiryDate(expiryDate);
        stock.setLastUpdated(LocalDateTime.now());

        if (imageFile != null && !imageFile.isEmpty()) {
            if (stock.getImage() != null && !stock.getImage().isEmpty()) {
                medicationService.getFileStorageService().deleteFile(stock.getImage());
            }
            String fileName = medicationService.getFileStorageService().storeFile(imageFile);
            stock.setImage(fileName);
        }

        return userStockRepository.save(stock);
    }

    public List<UserStock> getRandomStockByUserId(Long userId, int limit) {
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(0, limit);
        return userStockRepository.findRandomByUserId(userId, pageable);
    }
}
