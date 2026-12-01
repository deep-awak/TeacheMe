package com.teachme.auth.service;

import com.teachme.auth.domain.AuthUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;

@Service
public class JwtSessionService {
    private static final Duration SESSION_TTL = Duration.ofDays(7);

    private final JwtEncoder jwtEncoder;
    private final String issuer;
    private final boolean secureCookie;

    public JwtSessionService(
            JwtEncoder jwtEncoder,
            @Value("${teachme.security.jwt.issuer}") String issuer,
            @Value("${teachme.security.secure-cookie}") boolean secureCookie
    ) {
        this.jwtEncoder = jwtEncoder;
        this.issuer = issuer;
        this.secureCookie = secureCookie;
    }

    public void startSession(AuthUser user, HttpServletResponse response) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .issuedAt(now)
                .expiresAt(now.plus(SESSION_TTL))
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("email_verified", user.isEmailVerified())
                .claim("role", user.getRole().name())
                .claim("status", user.getAccountStatus().name())
                .claim("identifiant", user.getIdentifiant())
                .claim("name", user.getFullName())
                .claim("created_at", user.getCreatedAt().toString())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(),
                claims
        )).getTokenValue();

        ResponseCookie cookie = ResponseCookie.from("teachme_session", token)
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Lax")
                .path("/")
                .maxAge(SESSION_TTL)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public void clearSession(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from("teachme_session", "")
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}