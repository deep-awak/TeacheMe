package com.teachme.education.repository;

import com.teachme.education.domain.LearningProgress;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LearningProgressRepository extends JpaRepository<LearningProgress, UUID> {
    Optional<LearningProgress> findByUserIdAndProgramId(UUID userId, String programId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from LearningProgress p where p.userId = :userId and p.programId = :programId")
    Optional<LearningProgress> findForUpdate(@Param("userId") UUID userId, @Param("programId") String programId);

    List<LearningProgress> findAllByProgramIdOrderByWeeklyXpDesc(String programId);

    List<LearningProgress> findAllByUserId(UUID userId);
}