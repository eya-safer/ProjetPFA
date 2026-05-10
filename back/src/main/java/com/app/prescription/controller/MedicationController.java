package com.app.prescription.controller;

import com.app.prescription.model.Medication;
import com.app.prescription.service.MedicationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/medications")
@RequiredArgsConstructor
public class MedicationController {
    private final MedicationService medicationService;

    @GetMapping
    public ResponseEntity<List<Medication>> getAllMedications() {
        return ResponseEntity.ok(medicationService.findAll());
    }

    @GetMapping("/search")
    public ResponseEntity<List<Medication>> searchMedications(@RequestParam String query) {
        return ResponseEntity.ok(medicationService.searchMedications(query));
    }

}
