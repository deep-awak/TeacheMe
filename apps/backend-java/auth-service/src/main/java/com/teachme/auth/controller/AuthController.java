package com.teachme.auth.controller;

import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.dto.PublicUserResponse;
import com.teachme.auth.service.IdentityService;
import com.teachme.auth.service.JwtSessionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.UUID;

@RestController
public class AuthController {
    private final IdentityService identityService;
    private final JwtSessionService sessions;
    private final String googleClientId;
    private final String googleClientSecret;

    public AuthController(
            IdentityService identityService,
            JwtSessionService sessions,
            @Value("${teachme.google.client-id}") String googleClientId,
            @Value("${teachme.google.client-secret}") String googleClientSecret
    ) {
        this.identityService = identityService;
        this.sessions = sessions;
        this.googleClientId = googleClientId;
        this.googleClientSecret = googleClientSecret;
    }

    @PostMapping("/api/auth/google")
    public GoogleAuthorizationResponse startGoogleLogin(
            HttpServletRequest request,
            @Valid @RequestBody GoogleLoginRequest loginRequest
    ) {
        if (!StringUtils.hasText(googleClientId) || !StringUtils.hasText(googleClientSecret)) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "La connexion Google n’est pas configurée par l’administrateur."
            );
        }
        String mode = loginRequest.mode();
        var session = request.getSession("register".equals(mode));
        if (session != null) {
            if ("register".equals(mode)) {
                session.setAttribute("teachme.registration", new StudentRegistrationDetails(
                        loginRequest.nomComplet().trim(),
                        loginRequest.classeId().trim(),
                        loginRequest.consentementMineur()
                ));
            } else {
                session.removeAttribute("teachme.registration");
            }
        }
        return new GoogleAuthorizationResponse("/api/auth/oauth2/authorization/google");
    }

    @GetMapping("/api/auth/csrf")
    public CsrfResponse csrf(CsrfToken csrfToken) {
        return new CsrfResponse(csrfToken.getToken());
    }

    @GetMapping("/api/auth/me")
    public Map<String, PublicUserResponse> currentUser(@AuthenticationPrincipal Jwt jwt) {
        UUID userId;
        try {
            userId = UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
        AuthUser user = identityService.getCurrentUser(userId);
        if (user == null || user.getAccountStatus() == AccountStatus.SUSPENDU) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session expirée.");
        }
        return Map.of("user", PublicUserResponse.from(user));
    }

    @PostMapping("/api/auth/logout")
    public Map<String, Boolean> logout(HttpServletResponse response) {
        sessions.clearSession(response);
        SecurityContextHolder.clearContext();
        return Map.of("ok", true);
    }

    public record CsrfResponse(String token) {
    }

    public record GoogleLoginRequest(
            @NotBlank @Pattern(regexp = "login|register") String mode,
            @Size(min = 2, max = 80) String nomComplet,
            @Size(min = 1, max = 64) String classeId,
            Boolean consentementMineur
    ) {
        @AssertTrue(message = "Un nom, une classe et un consentement sont requis pour créer un compte élève.")
        public boolean hasValidRegistrationData() {
            return !"register".equals(mode)
                    || (StringUtils.hasText(nomComplet) && StringUtils.hasText(classeId)
                    && Boolean.TRUE.equals(consentementMineur));
        }
    }

    public record GoogleAuthorizationResponse(String authorizationUrl) {
    }
}