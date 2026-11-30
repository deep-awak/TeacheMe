package com.teachme.education.dto;

import java.time.Instant;
import java.util.List;

public record StudentAssessmentResponse(
        String id,
        String classeId,
        String classeNom,
        String titre,
        String matiere,
        String consigne,
        Instant startsAt,
        Instant endsAt,
        List<Question> questions,
        Attempt myAttempt
) {
    public record Question(String enonce, List<String> options) {
    }

    public record Attempt(Instant submittedAt, int score, int total) {
    }
}