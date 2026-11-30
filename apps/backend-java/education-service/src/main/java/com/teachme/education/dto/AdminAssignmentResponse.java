package com.teachme.education.dto;

import java.time.Instant;
import java.util.List;

public record AdminAssignmentResponse(
        String id,
        String classeId,
        String classeNom,
        String titre,
        String matiere,
        String consigne,
        Instant dueAt,
        int maxScore,
        List<Submission> submissions
) {
    public AdminAssignmentResponse {
        submissions = List.copyOf(submissions);
    }

    public record Submission(
            String id,
            String studentName,
            String fileName,
            Instant submittedAt,
            Integer score,
            String feedback,
            Instant gradedAt,
            String downloadUrl
    ) {
    }
}