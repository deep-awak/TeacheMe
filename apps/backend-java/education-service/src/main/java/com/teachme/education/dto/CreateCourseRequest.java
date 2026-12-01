package com.teachme.education.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateCourseRequest(
        @NotBlank @Size(min = 3, max = 100) String titre,
        @NotBlank @Size(min = 2, max = 60) String matiere,
        @NotBlank @Size(max = 64) String classeId,
        @NotBlank @Size(min = 5, max = 400) String description,
        @Pattern(regexp = "^\\d{4}-\\d{4}$") String anneeScolaire,
        @Pattern(regexp = "LECON|EXERCICE|EXAMEN|CONCOURS") String typeRessource,
        @Size(max = 120) String chapitre,
        Boolean isPublic,
        @Pattern(regexp = "^[A-Za-z0-9_-]{11}$") String videoId,
        @Size(max = 80) String videoCredit,
        String illustration
) {
    @AssertTrue
    public boolean hasSupportedIllustration() {
        return illustration == null || illustration.matches("fractions|equations|mouvement");
    }

    public boolean isPublicCourse() {
        return Boolean.TRUE.equals(isPublic);
    }
}