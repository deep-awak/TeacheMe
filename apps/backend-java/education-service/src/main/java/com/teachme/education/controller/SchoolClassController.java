package com.teachme.education.controller;

import com.teachme.education.dto.SchoolClassResponse;
import com.teachme.education.service.AuthAuthorizationClient;
import com.teachme.education.service.SchoolClassService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class SchoolClassController {
    private final AuthAuthorizationClient authorization;
    private final SchoolClassService schoolClasses;

    @GetMapping("/api/classes")
    public Map<String, Object> list() {
        return Map.of("classes", schoolClasses.list().stream().map(SchoolClassResponse::from).toList());
    }

    @PostMapping("/api/admin/classes")
    public Map<String, SchoolClassResponse> create(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateSchoolClassRequest request
    ) {
        requireSuperadmin(identity);
        return Map.of("classe", SchoolClassResponse.from(schoolClasses.create(request.nom(), request.niveau())));
    }

    private void requireSuperadmin(Jwt identity) {
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(
                java.util.UUID.fromString(identity.getSubject())
        );
        if (!"SUPERADMIN".equals(access.role()) || !"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le superadmin peut créer une classe.");
        }
    }

    public record CreateSchoolClassRequest(
            @NotBlank @Size(min = 2, max = 50) String nom,
            @NotBlank @Size(min = 2, max = 40) String niveau
    ) {
    }
}