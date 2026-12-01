package com.teachme.education.dto;

import java.time.Instant;

public record StudentAssignmentResponse(
        String id,
        String classeId,
        String classeNom,
        String titre,
        String matiere,
        String consigne,
        Instant dueAt,
        int maxScore,
        Submission mySubmission
) {
    public record Submission(
            String id,
            String fileName,
            Instant submittedAt,
            Integer score,
            String feedback,
            Instant gradedAt,
            String downloadUrl
    ) {
    }
}