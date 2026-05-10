package com.app.prescription.controller;

import com.app.prescription.model.UserStock;
import com.app.prescription.service.UserStockService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
public class UserStockController {
    private final UserStockService userStockService;

    @GetMapping("/{userId}")
    public ResponseEntity<List<UserStock>> getUserStock(@PathVariable Long userId) {
        return ResponseEntity.ok(userStockService.findByUserId(userId));
    }

    @PostMapping
    public ResponseEntity<UserStock> addStock(@RequestBody UserStock userStock) {
        return ResponseEntity.ok(userStockService.save(userStock));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStock(@PathVariable Long id) {
        userStockService.deleteById(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping(value = "/manual", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserStock> addManualStock(
            @RequestParam Long userId,
            @RequestParam Long medicationId,
            @RequestParam(required = false) Integer quantity,
            @RequestParam String expiryDate,
            @RequestParam(required = false) MultipartFile image) {
        
        LocalDate date = LocalDate.parse(expiryDate);
        return ResponseEntity.ok(userStockService.addManualStock(userId, medicationId, quantity, date, image));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserStock> updateStock(
            @PathVariable Long id,
            @RequestParam(required = false) Integer quantity,
            @RequestParam(required = false) String expiryDate,
            @RequestParam(required = false) MultipartFile image) {

        LocalDate date = (expiryDate != null && !expiryDate.isEmpty()) ? LocalDate.parse(expiryDate) : null;
        return ResponseEntity.ok(userStockService.updateStock(id, quantity, date, image));
    }

    @GetMapping("/{userId}/random")
    public ResponseEntity<List<UserStock>> getRandomStock(@PathVariable Long userId, @RequestParam(defaultValue = "5") int limit) {
        return ResponseEntity.ok(userStockService.getRandomStockByUserId(userId, limit));
    }
}
