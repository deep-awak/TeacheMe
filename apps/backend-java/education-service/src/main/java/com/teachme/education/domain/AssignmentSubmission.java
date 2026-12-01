package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "assignment_submissions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AssignmentSubmission {
    @Id
    private UUID id;

    @Column(name = "assignment_id", nullable = false)
    private UUID assignmentId;

    @Column(name = "student_id", nullable = false)
    private UUID studentId;

    @Column(name = "file_name", nullable = false, length = 180)
    private String fileName;

    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "storage_key", nullable = false, length = 255)
    private String storageKey;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    @Column
    private Integer score;

    @Column(length = 1200)
    private String feedback;

    @Column(name = "graded_by")
    private UUID gradedBy;

    @Column(name = "graded_at")
    private Instant gradedAt;

    public static AssignmentSubmission create(
            UUID id,
            UUID assignmentId,
            UUID studentId,
            String fileName,
            String mimeType,
            long sizeBytes,
            String storageKey,
            Instant submittedAt
    ) {
        AssignmentSubmission submission = new AssignmentSubmission();
        submission.id = id;
        submission.assignmentId = assignmentId;
        submission.studentId = studentId;
        submission.replaceFile(fileName, mimeType, sizeBytes, storageKey, submittedAt);
        return submission;
    }

    public void replaceFile(String fileName, String mimeType, long sizeBytes, String storageKey, Instant submittedAt) {
        this.fileName = fileName;
        this.mimeType = mimeType;
        this.sizeBytes = sizeBytes;
        this.storageKey = storageKey;
        this.submittedAt = submittedAt;
        this.score = null;
        this.feedback = null;
        this.gradedBy = null;
        this.gradedAt = null;
    }

    public void grade(int score, String feedback, UUID gradedBy, Instant gradedAt) {
        this.score = score;
        this.feedback = feedback;
        this.gradedBy = gradedBy;
        this.gradedAt = gradedAt;
    }
}