package com.teachme.auth.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
public class GoogleLoginFailureHandler implements AuthenticationFailureHandler {
    private final String frontendBaseUrl;

    public GoogleLoginFailureHandler(@Value("${teachme.frontend-base-url}") String frontendBaseUrl) {
        this.frontendBaseUrl = frontendBaseUrl;
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException, ServletException {
        if (request.getSession(false) != null) {
            request.getSession(false).invalidate();
        }
        String redirectUrl = UriComponentsBuilder.fromUriString(frontendBaseUrl)
                .queryParam("authError", "google_login_failed")
                .build()
                .toUriString();
        response.sendRedirect(redirectUrl);
    }
}