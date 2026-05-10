package com.app.prescription.repository;

import com.app.prescription.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByUserId(Long userId);
    @org.springframework.data.jpa.repository.Modifying
    void deleteByScanDateBefore(LocalDateTime date);
}
