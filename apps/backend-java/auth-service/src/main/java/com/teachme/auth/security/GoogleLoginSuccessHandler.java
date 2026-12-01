package com.teachme.auth.security;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.GoogleIdentity;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.domain.UserRole;
import com.teachme.auth.service.IdentityService;
import com.teachme.auth.service.JwtSessionService;
import com.teachme.auth.service.RegistrationRequiredException;
import com.teachme.auth.service.StudentProfileClient;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
public class GoogleLoginSuccessHandler implements AuthenticationSuccessHandler {
    private final IdentityService identityService;
    private final JwtSessionService sessions;
    private final StudentProfileClient studentProfiles;
    private final String frontendBaseUrl;

    public GoogleLoginSuccessHandler(
            IdentityService identityService,
            JwtSessionService sessions,
            StudentProfileClient studentProfiles,
            @Value("${teachme.frontend-base-url}") String frontendBaseUrl
    ) {
        this.identityService = identityService;
        this.sessions = sessions;
        this.studentProfiles = studentProfiles;
        this.frontendBaseUrl = frontendBaseUrl;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        if (!(authentication.getPrincipal() instanceof OidcUser googleUser)) {
            redirectWithError(response, "google_login_failed");
            return;
        }

        try {
            HttpSession loginSession = request.getSession(false);
            StudentRegistrationDetails registrationDetails = loginSession == null
                    ? null
                    : (StudentRegistrationDetails) loginSession.getAttribute("teachme.registration");
            if (loginSession != null) {
                loginSession.invalidate();
            }
            AuthUser user = identityService.authenticate(new GoogleIdentity(
                    googleUser.getSubject(),
                    googleUser.getEmail(),
                    googleUser.getFullName(),
                    Boolean.TRUE.equals(googleUser.getAttribute("email_verified"))
            ), registrationDetails);
            if (user.getAccountStatus() == AccountStatus.SUSPENDU) {
                redirectWithError(response, "account_unavailable");
                return;
            }
            if (registrationDetails != null
                    && user.getRole() == UserRole.ETUDIANT_BENEFICIAIRE
                    && user.getAccountStatus() == AccountStatus.EN_ATTENTE) {
                studentProfiles.createRegistrationProfile(user.getId(), registrationDetails);
            }
            sessions.startSession(user, response);
            response.sendRedirect(frontendBaseUrl);
        } catch (RegistrationRequiredException exception) {
            redirectWithError(response, "registration_required");
        } catch (RuntimeException exception) {
            redirectWithError(response, "google_identity_unavailable");
        }
    }

    private void redirectWithError(HttpServletResponse response, String code) throws IOException {
        String redirectUrl = UriComponentsBuilder.fromUriString(frontendBaseUrl)
                .queryParam("authError", code)
                .build()
                .toUriString();
        response.sendRedirect(redirectUrl);
    }
}