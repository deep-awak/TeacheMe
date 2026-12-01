package com.teachme.education.controller;

import com.teachme.education.dto.LearningProgressResponse;
import com.teachme.education.dto.OfficialProgramResponse;
import com.teachme.education.service.OfficialProgramLearningService;
import com.teachme.education.service.OfficialProgramService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class OfficialProgramController {
    private final OfficialProgramService officialPrograms;
    private final OfficialProgramLearningService learning;

    @GetMapping("/api/admin/official-programs")
    public Map<String, List<OfficialProgramResponse>> list(@AuthenticationPrincipal Jwt identity) {
        return Map.of("programs", officialPrograms.listOfficialPrograms(identity));
    }

    @PostMapping("/api/admin/official-programs/synchronize")
    public Map<String, List<OfficialProgramResponse>> synchronize(@AuthenticationPrincipal Jwt identity) {
        return Map.of("programs", officialPrograms.synchronizeOfficialPrograms(identity));
    }

    @PostMapping("/api/admin/official-programs/synchronize-and-publish")
    public Map<String, Object> synchronizeAndPublish(@AuthenticationPrincipal Jwt identity) {
        OfficialProgramService.SyncResult result = officialPrograms.synchronizeAndPublishOfficialPrograms(identity);
        return Map.of(
                "programs", result.programs(),
                "publishedCount", result.publishedCount(),
                "coursesCreated", result.coursesCreated()
        );
    }

    @PostMapping(value = "/api/admin/official-programs/classes/{classId}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, OfficialProgramResponse> upload(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String classId,
            @RequestPart("file") MultipartFile file
    ) throws IOException {
        return Map.of("program", officialPrograms.uploadOfficialProgram(identity, classId, file.getOriginalFilename(), file.getBytes()));
    }

    @PostMapping("/api/admin/official-programs/{programId}/analyze")
    public Map<String, OfficialProgramResponse> analyze(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId
    ) {
        return Map.of("program", officialPrograms.analyzeOfficialProgram(identity, programId));
    }

    @PostMapping("/api/admin/official-programs/{programId}/validate")
    public Map<String, OfficialProgramResponse> validate(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId
    ) {
        return Map.of("program", officialPrograms.validateOfficialProgram(identity, programId));
    }

    @PostMapping("/api/admin/official-programs/{programId}/publish")
    public Map<String, OfficialProgramResponse> publish(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId
    ) {
        return Map.of("program", officialPrograms.publishOfficialProgram(identity, programId));
    }

    @GetMapping("/api/admin/official-programs/{programId}/download")
    public ResponseEntity<byte[]> download(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId
    ) {
        OfficialProgramService.DownloadedProgram download = officialPrograms.downloadOfficialProgram(identity, programId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(download.name()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(download.bytes());
    }

    @GetMapping("/api/official-programs/{programId}/progress")
    public Map<String, Object> progress(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId
    ) {
        OfficialProgramLearningService.LearningData result = learning.getProgress(identity, programId);
        return Map.of("progress", result.progress(), "leaderboard", result.leaderboard());
    }

    @PostMapping("/api/official-programs/{programId}/chapters/{chapterId}/pretest")
    public Map<String, Object> submitPretest(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId,
            @PathVariable String chapterId,
            @Valid @RequestBody AnswersRequest request
    ) {
        OfficialProgramLearningService.QuizResult result = learning.submitPretest(
                identity, programId, chapterId, request.answers()
        );
        return Map.of("progress", result.progress(), "score", result.score(), "passed", result.passed());
    }

    @PostMapping("/api/official-programs/{programId}/chapters/{chapterId}/quiz")
    public Map<String, Object> submitQuiz(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId,
            @PathVariable String chapterId,
            @Valid @RequestBody QuizRequest request
    ) {
        OfficialProgramLearningService.QuizResult result = learning.submitQuiz(
                identity, programId, chapterId, request.answers(), request.notes()
        );
        return Map.of("progress", result.progress(), "score", result.score());
    }

    @PatchMapping("/api/official-programs/{programId}/chapters/{chapterId}/notes")
    public Map<String, LearningProgressResponse> saveNotes(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String programId,
            @PathVariable String chapterId,
            @Valid @RequestBody NotesRequest request
    ) {
        return Map.of("progress", learning.saveNotes(identity, programId, chapterId, request.notes()));
    }

    @GetMapping("/api/official-programs/classes/{classId}/published")
    public Map<String, Object> published(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String classId
    ) {
        OfficialProgramService.PublishedProgram result = officialPrograms.getPublishedOfficialProgram(identity, classId);
        Map<String, Object> response = new HashMap<>();
        response.put("program", result.program());
        return response;
    }

    @GetMapping("/api/official-programs/context")
    public Map<String, List<OfficialProgramLearningService.OfficialProgramChunkResponse>> searchContext(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam String classeId,
            @RequestParam(required = false) String matiere,
            @RequestParam(required = false, defaultValue = "") String query
    ) {
        return Map.of("chunks", learning.searchContext(classeId, matiere, query, identity));
    }

    public record AnswersRequest(@NotEmpty @Size(max = 100) List<Integer> answers) {
    }

    public record QuizRequest(
            @NotEmpty @Size(max = 100) List<Integer> answers,
            @Size(max = 4000) String notes
    ) {
    }

    public record NotesRequest(@Size(max = 4000) String notes) {
    }
}