package com.teachme.education.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CreateAssignmentRequest(
        @NotBlank @Size(max = 64) String classeId,
        @NotBlank @Size(min = 4, max = 120) String titre,
        @NotBlank @Size(min = 2, max = 60) String matiere,
        @NotBlank @Size(min = 10, max = 1200) String consigne,
        @NotNull @Future Instant dueAt,
        @Min(1) @Max(1000) int maxScore
) {
}