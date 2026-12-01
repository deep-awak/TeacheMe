package com.teachme.sessions.domain;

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
@Table(name = "session_feedback")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SessionFeedback {
    @Id
    @Column(length = 40)
    private String id;

    @Column(name = "session_id", nullable = false, length = 40)
    private String sessionId;

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(name = "author_name", nullable = false, length = 120)
    private String authorName;

    @Column(name = "organizer_id", nullable = false)
    private UUID organizerId;

    @Column(nullable = false)
    private int rating;

    @Column(nullable = false, length = 500)
    private String comment;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static SessionFeedback create(
            String id, String sessionId, UUID authorId, String authorName,
            UUID organizerId, int rating, String comment, Instant createdAt
    ) {
        SessionFeedback feedback = new SessionFeedback();
        feedback.id = id;
        feedback.sessionId = sessionId;
        feedback.authorId = authorId;
        feedback.authorName = authorName;
        feedback.organizerId = organizerId;
        feedback.rating = rating;
        feedback.comment = comment;
        feedback.createdAt = createdAt;
        return feedback;
    }
}