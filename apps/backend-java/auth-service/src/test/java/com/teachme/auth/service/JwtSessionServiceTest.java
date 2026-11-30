package com.teachme.auth.service;

import com.teachme.auth.domain.AuthUser;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtSessionServiceTest {
    @Test
    void issuesHttpOnlySecureCookieWithSevenDayLifetimeInProduction() {
        JwtEncoder encoder = mock(JwtEncoder.class);
        Jwt jwt = mock(Jwt.class);
        when(jwt.getTokenValue()).thenReturn("signed.jwt.token");
        when(encoder.encode(any(JwtEncoderParameters.class))).thenReturn(jwt);
        JwtSessionService sessions = new JwtSessionService(encoder, "teachme-auth", true);
        AuthUser user = AuthUser.pendingStudent(
                UUID.randomUUID(), "google-sub", "student@example.org", "student-12345678", "Student"
        );
        MockHttpServletResponse response = new MockHttpServletResponse();

        sessions.startSession(user, response);

        String cookie = response.getHeader("Set-Cookie");
        assertTrue(cookie.contains("teachme_session=signed.jwt.token"));
        assertTrue(cookie.contains("HttpOnly"));
        assertTrue(cookie.contains("Secure"));
        assertTrue(cookie.contains("SameSite=Lax"));
        assertTrue(cookie.contains("Max-Age=604800"));
    }
}