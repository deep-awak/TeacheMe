package com.teachme.education.controller;

import com.teachme.education.dto.CreateAssessmentRequest;
import com.teachme.education.dto.StudentAssessmentResponse;
import com.teachme.education.service.AssessmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Validated
public class AssessmentController {
    private final AssessmentService assessments;

    @GetMapping("/api/assessments")
    public Map<String, List<StudentAssessmentResponse>> list(@AuthenticationPrincipal Jwt identity) {
        return Map.of("assessments", assessments.listForCurrentClass(identity));
    }

    @PostMapping("/api/assessments/{id}/submit")
    public Map<String, StudentAssessmentResponse> submit(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody SubmitAssessmentRequest request
    ) {
        return Map.of("assessment", assessments.submit(identity, id, request.answers()));
    }

    @PostMapping("/api/admin/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, AssessmentService.CreatedAssessment> create(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateAssessmentRequest request
    ) {
        return Map.of("assessment", assessments.create(identity, request));
    }

    public record SubmitAssessmentRequest(
            @NotEmpty @Size(max = 20) List<@NotNull @Min(0) @Max(5) Integer> answers
    ) {
    }
}