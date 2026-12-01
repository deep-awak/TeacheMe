package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "assessments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Assessment {
    @Id
    @Column(length = 80)
    private String id;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 60)
    private String subject;

    @Column(nullable = false, length = 1200)
    private String instructions;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Question> questions;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static Assessment create(
            String id,
            String classId,
            String title,
            String subject,
            String instructions,
            Instant startsAt,
            Instant endsAt,
            List<Question> questions,
            UUID createdBy,
            Instant createdAt
    ) {
        Assessment assessment = new Assessment();
        assessment.id = id;
        assessment.classId = classId;
        assessment.title = title;
        assessment.subject = subject;
        assessment.instructions = instructions;
        assessment.startsAt = startsAt;
        assessment.endsAt = endsAt;
        assessment.questions = List.copyOf(questions);
        assessment.createdBy = createdBy;
        assessment.createdAt = createdAt;
        return assessment;
    }

    public record Question(String enonce, List<String> options, int correctIndex) {
        public Question {
            options = List.copyOf(options);
        }
    }
}