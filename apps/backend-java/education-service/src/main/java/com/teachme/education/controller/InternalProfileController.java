package com.teachme.education.controller;

import com.teachme.education.service.StudentProfileService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import java.util.List;

@RestController
public class InternalProfileController {
    private final StudentProfileService profiles;
    private final String internalServiceToken;

    public InternalProfileController(
            StudentProfileService profiles,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        if (internalServiceToken.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("INTERNAL_SERVICE_TOKEN must contain at least 32 bytes.");
        }
        this.profiles = profiles;
        this.internalServiceToken = internalServiceToken;
    }

    @PostMapping("/internal/profiles")
    public void register(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @Valid @RequestBody RegistrationProfileRequest request
    ) {
        if (!MessageDigest.isEqual(
                internalServiceToken.getBytes(StandardCharsets.UTF_8),
                serviceToken.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Service interne non autorisé.");
        }
        profiles.register(request.userId(), request.fullName(), request.classId(), request.guardianConsent());
    }

    @GetMapping("/internal/profiles/{userId}")
    public StudentProfileService.InternalProfile profile(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @PathVariable UUID userId
    ) {
        requireInternalService(serviceToken);
        return profiles.internalProfile(userId);
    }

    @GetMapping("/internal/classes/{classId}/profiles")
    public List<StudentProfileService.InternalProfile> profilesForClass(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @PathVariable String classId
    ) {
        requireInternalService(serviceToken);
        return profiles.internalProfilesForClass(classId);
    }

    private void requireInternalService(String serviceToken) {
        if (!MessageDigest.isEqual(
                internalServiceToken.getBytes(StandardCharsets.UTF_8),
                serviceToken.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Service interne non autorisé.");
        }
    }

    public record RegistrationProfileRequest(
            @NotNull UUID userId,
            @NotBlank @Size(min = 2, max = 80) String fullName,
            @NotBlank @Size(max = 64) String classId,
            boolean guardianConsent
    ) {
    }
}