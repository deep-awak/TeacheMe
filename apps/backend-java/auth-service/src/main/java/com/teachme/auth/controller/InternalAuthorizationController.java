package com.teachme.auth.controller;

import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.repository.AuthUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import java.util.List;

@RestController
public class InternalAuthorizationController {
    private final AuthUserRepository users;
    private final String internalServiceToken;

    public InternalAuthorizationController(
            AuthUserRepository users,
            @Value("${teachme.internal-service-token}") String internalServiceToken
    ) {
        this.users = users;
        this.internalServiceToken = internalServiceToken;
    }

    @GetMapping("/internal/users/{userId}/authorization")
    public AuthorizationResponse authorization(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @PathVariable UUID userId
    ) {
        if (!MessageDigest.isEqual(
                internalServiceToken.getBytes(StandardCharsets.UTF_8),
                serviceToken.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Service interne non autorisé.");
        }
        AuthUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Compte introuvable."));
        return new AuthorizationResponse(user.getId(), user.getRole().name(), user.getAccountStatus().name());
    }

    @GetMapping("/internal/users/summaries")
    public List<UserSummaryResponse> summaries(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @RequestParam List<UUID> ids
    ) {
        requireInternalService(serviceToken);
        if (ids.size() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La demande ne peut contenir plus de 100 utilisateurs.");
        }
        return users.findAllById(ids).stream()
                .map(user -> new UserSummaryResponse(
                        user.getId(), user.getFullName(), user.getIdentifiant(),
                        user.getRole().name(), user.getAccountStatus().name()
                ))
                .toList();
    }

    @GetMapping("/internal/users/by-identifiants")
    public List<UserSummaryResponse> summariesByIdentifiants(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @RequestParam List<String> values
    ) {
        requireInternalService(serviceToken);
        if (values.size() > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La demande ne peut contenir plus de 50 identifiants.");
        }
        return users.findAllByIdentifiantIn(values.stream().map(String::trim).toList()).stream()
                .map(user -> new UserSummaryResponse(
                        user.getId(), user.getFullName(), user.getIdentifiant(),
                        user.getRole().name(), user.getAccountStatus().name()
                ))
                .toList();
    }

    @GetMapping("/internal/users/{userId}/contact")
    public UserContactResponse contact(
            @RequestHeader("X-Internal-Service-Token") String serviceToken,
            @PathVariable UUID userId
    ) {
        requireInternalService(serviceToken);
        AuthUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Compte introuvable."));
        return new UserContactResponse(user.getId(), user.getFullName(), user.getEmail(),
                user.getRole().name(), user.getAccountStatus().name());
    }

    @GetMapping("/internal/users/educators")
    public List<UserContactResponse> educators(@RequestHeader("X-Internal-Service-Token") String serviceToken) {
        requireInternalService(serviceToken);
        return users.findAll().stream()
                .filter(user -> "SUPERADMIN".equals(user.getRole().name()) && "VALIDE".equals(user.getAccountStatus().name()))
                .map(user -> new UserContactResponse(user.getId(), user.getFullName(), user.getEmail(),
                        user.getRole().name(), user.getAccountStatus().name()))
                .toList();
    }

    private void requireInternalService(String serviceToken) {
        if (!MessageDigest.isEqual(
                internalServiceToken.getBytes(StandardCharsets.UTF_8),
                serviceToken.getBytes(StandardCharsets.UTF_8)
        )) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Service interne non autorisé.");
        }
    }

    public record AuthorizationResponse(UUID userId, String role, String status) {
    }

    public record UserSummaryResponse(UUID userId, String nomComplet, String identifiant, String role, String status) {
    }

    public record UserContactResponse(UUID userId, String nomComplet, String email, String role, String status) {
    }
}