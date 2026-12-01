package com.teachme.auth.security;

import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.GoogleIdentity;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.service.IdentityService;
import com.teachme.auth.service.JwtSessionService;
import com.teachme.auth.service.StudentProfileClient;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class GoogleLoginSuccessHandlerTest {
    @Test
    void acceptsVerifiedOidcClaimsAndStartsTheTeachMeSession() throws Exception {
        IdentityService identityService = mock(IdentityService.class);
        JwtSessionService sessions = mock(JwtSessionService.class);
        StudentProfileClient studentProfiles = mock(StudentProfileClient.class);
        OidcUser googleUser = mock(OidcUser.class);
        Authentication authentication = mock(Authentication.class);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/auth/oauth2/callback/google");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AuthUser user = AuthUser.pendingStudent(
                UUID.randomUUID(), "google-sub", "student@example.org", "student-12345678", "Student"
        );
        GoogleLoginSuccessHandler handler = new GoogleLoginSuccessHandler(
                identityService,
                sessions,
                studentProfiles,
                "http://localhost:5173"
        );
        StudentRegistrationDetails details = new StudentRegistrationDetails("Student", "cls-abc", true);
        request.getSession(true).setAttribute("teachme.registration", details);
        when(authentication.getPrincipal()).thenReturn(googleUser);
        when(googleUser.getSubject()).thenReturn("google-sub");
        when(googleUser.getEmail()).thenReturn("student@example.org");
        when(googleUser.getFullName()).thenReturn("Student");
        when(googleUser.getAttribute("email_verified")).thenReturn(true);
        when(identityService.authenticate(new GoogleIdentity("google-sub", "student@example.org", "Student", true), details))
                .thenReturn(user);

        handler.onAuthenticationSuccess(request, response, authentication);

        verify(sessions).startSession(user, response);
        verify(identityService).authenticate(
                new GoogleIdentity("google-sub", "student@example.org", "Student", true),
                details
        );
        verify(studentProfiles).createRegistrationProfile(user.getId(), details);
        assertEquals("http://localhost:5173", response.getRedirectedUrl());
    }

    @Test
    void doesNotIssueSessionWhenTheIdentityCannotBeAccepted() throws Exception {
        IdentityService identityService = mock(IdentityService.class);
        JwtSessionService sessions = mock(JwtSessionService.class);
        StudentProfileClient studentProfiles = mock(StudentProfileClient.class);
        OidcUser googleUser = mock(OidcUser.class);
        Authentication authentication = mock(Authentication.class);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/auth/oauth2/callback/google");
        MockHttpServletResponse response = new MockHttpServletResponse();
        GoogleLoginSuccessHandler handler = new GoogleLoginSuccessHandler(
                identityService,
                sessions,
                studentProfiles,
                "http://localhost:5173"
        );
        when(authentication.getPrincipal()).thenReturn(googleUser);
        when(googleUser.getSubject()).thenReturn("google-sub");
        when(googleUser.getEmail()).thenReturn("student@example.org");
        when(googleUser.getFullName()).thenReturn("Student");
        when(googleUser.getAttribute("email_verified")).thenReturn(false);
        when(identityService.authenticate(any(GoogleIdentity.class), eq(null)))
                .thenThrow(new IllegalArgumentException("unverified email"));

        handler.onAuthenticationSuccess(request, response, authentication);

        verify(sessions, never()).startSession(any(), any(HttpServletResponse.class));
        assertEquals("http://localhost:5173?authError=google_identity_unavailable", response.getRedirectedUrl());
    }
}