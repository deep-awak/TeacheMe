package com.teachme.education.controller;

import com.teachme.education.dto.CoursePageResponse;
import com.teachme.education.dto.CourseResponse;
import com.teachme.education.dto.CreateCourseRequest;
import com.teachme.education.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class CourseController {
    private final CourseService courses;

    @GetMapping("/api/courses/public")
    public Map<String, CoursePageResponse> listPublic(
            @RequestParam(required = false) String courseId,
            @RequestParam(required = false) String classeId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String anneeScolaire,
            @RequestParam(required = false) String matiere,
            @RequestParam(required = false) String typeRessource,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit,
            @AuthenticationPrincipal Jwt identity
    ) {
        return Map.of("courses", courses.list(
                new CourseService.CourseQuery(courseId, classeId, search, anneeScolaire, matiere, typeRessource, cursor, limit),
                identity,
                true
        ));
    }

    @GetMapping("/api/courses")
    public Map<String, CoursePageResponse> listPrivate(
            @RequestParam(required = false) String courseId,
            @RequestParam(required = false) String classeId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String anneeScolaire,
            @RequestParam(required = false) String matiere,
            @RequestParam(required = false) String typeRessource,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit,
            @AuthenticationPrincipal Jwt identity
    ) {
        return Map.of("courses", courses.list(
                new CourseService.CourseQuery(courseId, classeId, search, anneeScolaire, matiere, typeRessource, cursor, limit),
                identity,
                false
        ));
    }

    @PostMapping("/api/courses")
    public Map<String, CourseResponse> create(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        return Map.of("course", courses.create(identity, request));
    }

    @PostMapping(value = "/api/courses/{id}/assets", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, CourseResponse> uploadAsset(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @RequestPart("file") MultipartFile file
    ) throws java.io.IOException {
        return Map.of("course", courses.uploadAsset(identity, id, file.getOriginalFilename(), file.getBytes()));
    }

    @GetMapping("/api/courses/public-media/{assetId}")
    public ResponseEntity<byte[]> publicAsset(@PathVariable UUID assetId) {
        CourseService.StoredPublicAsset asset = courses.publicAsset(assetId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(asset.mimeType()));
        headers.setContentDisposition(ContentDisposition.inline().filename(asset.fileName()).build());
        headers.set("X-Content-Type-Options", "nosniff");
        headers.setCacheControl(CacheControl.maxAge(java.time.Duration.ofHours(1)).cachePublic());
        return ResponseEntity.ok().headers(headers).body(asset.bytes());
    }
}