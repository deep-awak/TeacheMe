package com.teachme.education.repository;

import com.teachme.education.domain.AssessmentAttempt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AssessmentAttemptRepository extends JpaRepository<AssessmentAttempt, UUID> {
    Optional<AssessmentAttempt> findByAssessmentIdAndUserId(String assessmentId, UUID userId);

    boolean existsByAssessmentIdAndUserId(String assessmentId, UUID userId);
}