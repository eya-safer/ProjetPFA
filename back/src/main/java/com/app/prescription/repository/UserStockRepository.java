package com.app.prescription.repository;

import com.app.prescription.model.UserStock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserStockRepository extends JpaRepository<UserStock, Long> {
    @Query("SELECT us FROM UserStock us JOIN FETCH us.medication WHERE us.user.id = :userId")
    List<UserStock> findByUserId(@Param("userId") Long userId);
    Optional<UserStock> findByUserIdAndMedicationId(Long userId, Long medicationId);
    Optional<UserStock> findByUserIdAndMedicationIdAndExpiryDate(Long userId, Long medicationId, LocalDate expiryDate);
    List<UserStock> findByExpiryDateBefore(LocalDate date);
    @org.springframework.data.jpa.repository.Modifying
    void deleteByExpiryDateBefore(LocalDate date);
    List<UserStock> findByUserIdAndMedicationNameContainingIgnoreCase(Long userId, String name);
    @Query("SELECT us FROM UserStock us JOIN FETCH us.medication WHERE us.user.id = :userId ORDER BY FUNCTION('RANDOM')")
    List<UserStock> findRandomByUserId(@Param("userId") Long userId, org.springframework.data.domain.Pageable pageable);

    @Query("SELECT COUNT(us) > 0 FROM UserStock us WHERE us.user.id = :userId AND LOWER(us.medication.name) LIKE LOWER(CONCAT('%', :medicationName, '%'))")
    boolean existsByUserIdAndMedicationNameContainingIgnoreCase(@Param("userId") Long userId, @Param("medicationName") String medicationName);
}
