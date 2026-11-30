package com.teachme.education.dto;

import com.teachme.education.domain.Assessment;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record CreateAssessmentRequest(
        @NotBlank @Size(max = 64) String classeId,
        @NotBlank @Size(min = 4, max = 120) String titre,
        @NotBlank @Size(min = 2, max = 60) String matiere,
        @NotBlank @Size(min = 10, max = 1200) String consigne,
        @NotNull Instant startsAt,
        @NotNull Instant endsAt,
        @NotEmpty @Size(max = 20) List<@Valid QuestionRequest> questions
) {
    @AssertTrue(message = "La fin doit être après le début.")
    public boolean hasValidTimeRange() {
        return startsAt == null || endsAt == null || endsAt.isAfter(startsAt);
    }

    public List<Assessment.Question> toQuestions() {
        return questions.stream().map(question -> new Assessment.Question(
                question.enonce(), question.options(), question.correctIndex()
        )).toList();
    }

    public record QuestionRequest(
            @NotBlank @Size(min = 5, max = 1000) String enonce,
            @NotEmpty @Size(min = 2, max = 6) List<@NotBlank @Size(max = 200) String> options,
            @NotNull @Min(0) Integer correctIndex
    ) {
        @AssertTrue(message = "La bonne réponse doit correspondre à une option.")
        public boolean hasValidCorrectIndex() {
            return options == null || correctIndex == null || correctIndex < options.size();
        }
    }
}