package com.teachme.sessions.dto;

import com.teachme.sessions.domain.SessionFeedback;

import java.time.Instant;
import java.util.UUID;

public record SessionFeedbackResponse(
        String id,
        String sessionId,
        UUID auteurId,
        String auteurNom,
        UUID animateurId,
        int note,
        String commentaire,
        Instant createdAt
) {
    public static SessionFeedbackResponse from(SessionFeedback feedback) {
        return new SessionFeedbackResponse(feedback.getId(), feedback.getSessionId(), feedback.getAuthorId(),
                feedback.getAuthorName(), feedback.getOrganizerId(), feedback.getRating(), feedback.getComment(),
                feedback.getCreatedAt());
    }
}