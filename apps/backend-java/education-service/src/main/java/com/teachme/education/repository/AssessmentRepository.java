package com.teachme.education.repository;

import com.teachme.education.domain.Assessment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AssessmentRepository extends JpaRepository<Assessment, String> {
    List<Assessment> findAllByClassIdOrderByStartsAtAsc(String classId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select assessment from Assessment assessment where assessment.id = :id")
    Optional<Assessment> findForUpdate(@Param("id") String id);
}