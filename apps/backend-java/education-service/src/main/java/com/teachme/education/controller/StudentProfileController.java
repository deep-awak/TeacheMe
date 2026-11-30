package com.teachme.education.controller;

import com.teachme.education.dto.PublicUserResponse;
import com.teachme.education.service.StudentProfileService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class StudentProfileController {
    private final StudentProfileService profiles;

    @GetMapping("/api/profile")
    public Map<String, PublicUserResponse> currentProfile(@AuthenticationPrincipal Jwt identity) {
        return Map.of("user", profiles.get(userId(identity), identity));
    }

    @PutMapping("/api/profile")
    public Map<String, PublicUserResponse> update(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody UpdateStudentProfileRequest request
    ) {
        PublicUserResponse user = profiles.update(
                userId(identity),
                identity,
                request.nomComplet(),
                request.classeId(),
                request.bio(),
                request.avatarId()
        );
        return Map.of("user", user);
    }

    private UUID userId(Jwt identity) {
        return UUID.fromString(identity.getSubject());
    }

    public record UpdateStudentProfileRequest(
            @NotBlank @Size(min = 2, max = 80) String nomComplet,
            @NotBlank @Size(max = 64) String classeId,
            @Size(max = 280) String bio,
            Integer avatarId
    ) {
    }
}