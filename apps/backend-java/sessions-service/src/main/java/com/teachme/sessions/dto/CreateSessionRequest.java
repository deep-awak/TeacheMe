package com.teachme.sessions.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;

public record CreateSessionRequest(
        @NotBlank @Size(min = 2, max = 60) String matiere,
        @NotBlank @Size(min = 4, max = 140) String theme,
        @Size(max = 30) List<@NotBlank @Size(max = 64) String> classeIds,
        @Size(max = 64) String classeId,
        @NotNull OffsetDateTime dateHeure,
        @NotNull OffsetDateTime dateFin,
        @Min(5) @Max(10) Integer nbPlaces
) {
}