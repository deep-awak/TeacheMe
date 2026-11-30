package com.teachme.sessions.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SessionFeedbackRequest(
        @Min(1) @Max(5) int note,
        @NotBlank @Size(min = 5, max = 500) String commentaire
) {
}