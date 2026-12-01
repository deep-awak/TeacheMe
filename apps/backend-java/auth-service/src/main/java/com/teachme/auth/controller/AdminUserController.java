package com.teachme.auth.controller;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.dto.PublicUserResponse;
import com.teachme.auth.service.AdminUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class AdminUserController {
    private final AdminUserService users;

    @GetMapping("/api/admin/users")
    public Map<String, AdminUserService.AdminUserPage> list(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) AccountStatus statut,
            @RequestParam(required = false) String cursor,
            @RequestParam(required = false) Integer limit
    ) {
        requireSuperadmin(identity);
        return Map.of("users", users.list(search, statut, cursor, limit));
    }

    @PostMapping("/api/admin/beneficiaries")
    public Map<String, Object> createBeneficiary(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateBeneficiaryRequest request
    ) {
        requireSuperadmin(identity);
        AuthUser user = users.createBeneficiary(new AdminUserService.CreateBeneficiaryRequest(
                request.identifiant(),
                request.emailFoyer(),
                request.nomComplet(),
                request.classeId(),
                request.consentementMineur()
        ));
        return Map.of("user", PublicUserResponse.from(user), "message", "Le compte élève est en attente de validation ONG.");
    }

    @PatchMapping("/api/admin/users/{userId}/status")
    public Map<String, PublicUserResponse> updateStatus(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable UUID userId,
            @Valid @RequestBody UpdateStatusRequest request
    ) {
        requireSuperadmin(identity);
        return Map.of("user", PublicUserResponse.from(users.updateStatus(userId, request.statut())));
    }

    private void requireSuperadmin(Jwt identity) {
        if (identity == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès réservé à un superadmin validé.");
        }
        users.requireSuperadmin(UUID.fromString(identity.getSubject()));
    }

    public record CreateBeneficiaryRequest(
            @NotBlank @Pattern(regexp = "^[a-zA-Z0-9._-]{3,40}$") String identifiant,
            @NotBlank @Email @Size(max = 254) String emailFoyer,
            @NotBlank @Size(min = 2, max = 80) String nomComplet,
            @NotBlank @Size(max = 64) String classeId,
            boolean consentementMineur
    ) {
        @AssertTrue(message = "Le consentement parental ou personnel est requis.")
        public boolean hasConsent() {
            return consentementMineur;
        }
    }

    public record UpdateStatusRequest(@NotNull AccountStatus statut) {
    }
}