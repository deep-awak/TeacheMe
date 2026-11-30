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
@Table(name = "assessment_attempts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AssessmentAttempt {
    @Id
    private UUID id;

    @Column(name = "assessment_id", nullable = false, length = 80)
    private String assessmentId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Integer> answers;

    @Column(nullable = false)
    private int score;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    public static AssessmentAttempt create(
            String assessmentId,
            UUID userId,
            List<Integer> answers,
            int score,
            Instant submittedAt
    ) {
        AssessmentAttempt attempt = new AssessmentAttempt();
        attempt.id = UUID.randomUUID();
        attempt.assessmentId = assessmentId;
        attempt.userId = userId;
        attempt.answers = List.copyOf(answers);
        attempt.score = score;
        attempt.submittedAt = submittedAt;
        return attempt;
    }
}