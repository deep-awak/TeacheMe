package com.teachme.education.controller;

import com.teachme.education.dto.AdminAssignmentResponse;
import com.teachme.education.dto.CreateAssignmentRequest;
import com.teachme.education.dto.StudentAssignmentResponse;
import com.teachme.education.service.AssignmentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Validated
public class AssignmentController {
    private final AssignmentService assignments;

    @GetMapping("/api/assignments")
    public Map<String, List<StudentAssignmentResponse>> list(@AuthenticationPrincipal Jwt identity) {
        return Map.of("assignments", assignments.listForCurrentClass(identity));
    }

    @PostMapping(value = "/api/assignments/{id}/submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, StudentAssignmentResponse> submit(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID id,
            @RequestPart("file") MultipartFile file
    ) throws java.io.IOException {
        return Map.of("assignment", assignments.submit(identity, id, file.getOriginalFilename(), file.getBytes()));
    }

    @GetMapping("/api/assignments/{id}/submissions/file")
    public ResponseEntity<byte[]> downloadOwn(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID id
    ) {
        return fileResponse(assignments.downloadOwnSubmission(identity, id));
    }

    @GetMapping("/api/admin/assignments")
    public Map<String, List<AdminAssignmentResponse>> listAdministration(@AuthenticationPrincipal Jwt identity) {
        return Map.of("assignments", assignments.listForAdministration(identity));
    }

    @PostMapping("/api/admin/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, AssignmentService.CreatedAssignment> create(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateAssignmentRequest request
    ) {
        return Map.of("assignment", assignments.create(identity, request));
    }

    @GetMapping("/api/admin/assignments/submissions/{id}/file")
    public ResponseEntity<byte[]> downloadForAdministration(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID id
    ) {
        return fileResponse(assignments.downloadForAdministration(identity, id));
    }

    @PatchMapping("/api/admin/assignments/submissions/{id}/grade")
    public Map<String, AdminAssignmentResponse.Submission> grade(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID id,
            @Valid @RequestBody GradeSubmissionRequest request
    ) {
        return Map.of("submission", assignments.grade(identity, id, request.score(), request.feedback()));
    }

    private ResponseEntity<byte[]> fileResponse(AssignmentService.DownloadedSubmission file) {
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(file.fileName(), StandardCharsets.UTF_8).build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.mimeType()))
                .contentLength(file.content().length)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore().cachePrivate())
                .body(file.content());
    }

    public record GradeSubmissionRequest(
            @Min(0) @Max(1000) int score,
            @Size(max = 1200) String feedback
    ) {
    }
}