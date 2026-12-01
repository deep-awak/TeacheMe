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
@Table(name = "assignments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Assignment {
    @Id
    private UUID id;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 60)
    private String subject;

    @Column(nullable = false, length = 1200)
    private String instructions;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;

    @Column(name = "max_score", nullable = false)
    private int maxScore;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static Assignment create(
            UUID id,
            String classId,
            String title,
            String subject,
            String instructions,
            Instant dueAt,
            int maxScore,
            UUID createdBy,
            Instant createdAt
    ) {
        Assignment assignment = new Assignment();
        assignment.id = id;
        assignment.classId = classId;
        assignment.title = title;
        assignment.subject = subject;
        assignment.instructions = instructions;
        assignment.dueAt = dueAt;
        assignment.maxScore = maxScore;
        assignment.createdBy = createdBy;
        assignment.createdAt = createdAt;
        return assignment;
    }
}