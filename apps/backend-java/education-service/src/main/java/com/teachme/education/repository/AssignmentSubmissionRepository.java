package com.teachme.education.repository;

import com.teachme.education.domain.AssignmentSubmission;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AssignmentSubmissionRepository extends JpaRepository<AssignmentSubmission, UUID> {
    Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(UUID assignmentId, UUID studentId);

    List<AssignmentSubmission> findAllByAssignmentIdInAndStudentId(Collection<UUID> assignmentIds, UUID studentId);

    List<AssignmentSubmission> findAllByAssignmentIdInOrderBySubmittedAtDesc(Collection<UUID> assignmentIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select submission from AssignmentSubmission submission where submission.assignmentId = :assignmentId and submission.studentId = :studentId")
    Optional<AssignmentSubmission> findForUpdateByAssignmentAndStudent(
            @Param("assignmentId") UUID assignmentId,
            @Param("studentId") UUID studentId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select submission from AssignmentSubmission submission where submission.id = :id")
    Optional<AssignmentSubmission> findForUpdate(@Param("id") UUID id);
}