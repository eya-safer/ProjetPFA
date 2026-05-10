package com.app.prescription.repository;

import com.app.prescription.model.Medication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MedicationRepository extends JpaRepository<Medication, Long> {
    Optional<Medication> findByNameIgnoreCase(String name);

    List<Medication> findTop10ByNameContainingIgnoreCase(String name);
}
