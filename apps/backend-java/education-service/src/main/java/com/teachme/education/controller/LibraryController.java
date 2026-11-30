package com.teachme.education.controller;

import com.teachme.education.service.LibraryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class LibraryController {
    private final LibraryService library;

    @GetMapping("/api/library")
    public Map<String, Object> list(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) String folderId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return library.list(identity, scope, folderId, search, cursor, limit);
    }

    @GetMapping("/api/library/recipients")
    public Map<String, Object> recipients(@AuthenticationPrincipal Jwt identity, @RequestParam(required = false) String search) {
        return library.listRecipients(identity, search);
    }

    @PostMapping("/api/library/folders")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createFolder(@AuthenticationPrincipal Jwt identity, @RequestBody Map<String, Object> request) {
        return library.createFolder(identity, request);
    }

    @PatchMapping("/api/library/folders/{id}")
    public Map<String, Object> updateFolder(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody Map<String, Object> request
    ) {
        return library.updateFolder(identity, id, request);
    }

    @DeleteMapping("/api/library/folders/{id}")
    public Map<String, Boolean> deleteFolder(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        library.deleteFolder(identity, id);
        return Map.of("ok", true);
    }

    @PostMapping(value = "/api/library", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> upload(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam String titre,
            @RequestParam String matiere,
            @RequestParam(required = false) String courseId,
            @RequestParam(required = false) String folderId,
            @RequestParam(required = false) String visibility,
            @RequestParam(required = false) String sharedWithIdentifiants,
            @RequestParam(required = false) String noteContent,
            @RequestParam(required = false) MultipartFile file
    ) {
        return library.upload(identity, titre, matiere, courseId, folderId, visibility, sharedWithIdentifiants, noteContent, file);
    }

    @PatchMapping("/api/library/{id}")
    public Map<String, Object> updateResource(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody Map<String, Object> request
    ) {
        return library.updateResource(identity, id, request);
    }

    @PatchMapping("/api/library/{id}/folder")
    public Map<String, Boolean> moveResource(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody Map<String, Object> request
    ) {
        library.moveResource(identity, id, request.get("folderId") == null ? null : request.get("folderId").toString());
        return Map.of("ok", true);
    }

    @PatchMapping("/api/library/{id}/visibility")
    public Map<String, Object> updateVisibility(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody Map<String, Object> request
    ) {
        return library.updateVisibility(identity, id, request);
    }

    @PostMapping("/api/library/{id}/share")
    public Map<String, Object> share(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestBody Map<String, Object> request
    ) {
        List<String> identifiers = new ArrayList<>();
        Object single = request.get("destinataireIdentifiant");
        if (single != null) identifiers.add(single.toString());
        Object multiple = request.get("destinataireIdentifiants");
        if (multiple instanceof List<?> values) values.stream().map(Object::toString).forEach(identifiers::add);
        return library.share(identity, id, identifiers);
    }

    @DeleteMapping("/api/library/{id}/share/{userId}")
    public Map<String, Object> unshare(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @PathVariable String userId
    ) {
        return library.unshare(identity, id, userId);
    }

    @GetMapping("/api/library/{id}/download")
    public ResponseEntity<byte[]> download(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestParam(defaultValue = "attachment") String disposition
    ) {
        if (!"attachment".equals(disposition) && !"inline".equals(disposition)) {
            throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST, "Mode de téléchargement invalide.");
        }
        LibraryService.DownloadedFile file = library.download(identity, id);
        ContentDisposition contentDisposition = ContentDisposition.builder(disposition)
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.mimeType()))
                .contentLength(file.content().length)
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore().cachePrivate())
                .body(file.content());
    }

    @DeleteMapping("/api/library/{id}")
    public Map<String, Boolean> deleteResource(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        library.deleteResource(identity, id);
        return Map.of("ok", true);
    }
}