package com.teachme.auth.service;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.GoogleIdentity;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.domain.UserRole;
import com.teachme.auth.repository.AuthUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
public class IdentityService {
    private final AuthUserRepository users;
    private final String initialAdminEmail;

    public IdentityService(
            AuthUserRepository users,
            @Value("${teachme.initial-admin-email:randriasolofo770@gmail.com}") String initialAdminEmail
    ) {
        this.users = users;
        this.initialAdminEmail = initialAdminEmail == null
                ? ""
                : initialAdminEmail.trim().toLowerCase(Locale.ROOT);
    }

    @Transactional
    public AuthUser authenticate(GoogleIdentity identity, StudentRegistrationDetails registrationDetails) {
        String email = normalizeAndValidate(identity);
        AuthUser bySubject = users.findByGoogleSubject(identity.subject()).orElse(null);
        if (bySubject != null) {
            users.findByEmailIgnoreCase(email)
                    .filter(existing -> !existing.getId().equals(bySubject.getId()))
                    .ifPresent(existing -> {
                        throw new IllegalStateException("The verified email is already assigned to another account.");
                    });
            bySubject.linkGoogleSubject(identity.subject(), email);
            promoteInitialAdminIfAvailable(bySubject, email);
            return users.save(bySubject);
        }

        AuthUser byEmail = users.findByEmailIgnoreCase(email).orElse(null);
        if (byEmail != null) {
            byEmail.linkGoogleSubject(identity.subject(), email);
            promoteInitialAdminIfAvailable(byEmail, email);
            return users.save(byEmail);
        }
        if (isInitialAdmin(email)) {
            if (!users.existsByRole(UserRole.SUPERADMIN)) {
                UUID userId = UUID.randomUUID();
                return users.save(AuthUser.firstSuperAdmin(
                        userId,
                        identity.subject(),
                        email,
                        generatedIdentifier(email, userId),
                        displayName(identity.name(), email)
                ));
            }
            throw new RegistrationRequiredException();
        }
        if (registrationDetails == null) {
            throw new RegistrationRequiredException();
        }
        if (!registrationDetails.guardianConsent() || registrationDetails.classId() == null
                || registrationDetails.classId().isBlank()) {
            throw new IllegalArgumentException("A class and guardian consent are required for student registration.");
        }

        UUID userId = UUID.randomUUID();
        String fullName = registrationDetails.fullName() == null || registrationDetails.fullName().isBlank()
                ? email.substring(0, email.indexOf('@'))
                : registrationDetails.fullName().trim();
        if (fullName.length() > 80) {
            fullName = fullName.substring(0, 80).trim();
        }
        AuthUser student = AuthUser.pendingStudent(
                userId,
                identity.subject(),
                email,
                generatedIdentifier(email, userId),
                fullName
        );
        return users.save(student);
    }

    private void promoteInitialAdminIfAvailable(AuthUser user, String email) {
        if (isInitialAdmin(email)
                && user.getRole() != UserRole.SUPERADMIN
                && user.getAccountStatus() != AccountStatus.SUSPENDU
                && !users.existsByRole(UserRole.SUPERADMIN)) {
            user.promoteToFirstSuperAdmin();
        }
    }

    private boolean isInitialAdmin(String email) {
        return !initialAdminEmail.isBlank() && initialAdminEmail.equals(email);
    }

    private String displayName(String preferredName, String email) {
        String fullName = preferredName == null || preferredName.isBlank()
                ? email.substring(0, email.indexOf('@'))
                : preferredName.trim();
        return fullName.length() > 80 ? fullName.substring(0, 80).trim() : fullName;
    }

    private String normalizeAndValidate(GoogleIdentity identity) {
        if (identity == null || identity.subject() == null || identity.subject().isBlank()) {
            throw new IllegalArgumentException("Google did not provide a valid subject.");
        }
        if (!identity.emailVerified()) {
            throw new IllegalArgumentException("A verified Google email address is required.");
        }
        if (identity.email() == null || !identity.email().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("Google did not provide a valid email address.");
        }
        return identity.email().trim().toLowerCase(Locale.ROOT);
    }

    private String generatedIdentifier(String email, UUID userId) {
        String localPart = email.substring(0, email.indexOf('@'))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._-]", "-");
        String suffix = userId.toString().replace("-", "").substring(0, 12);
        int localPartLength = Math.min(localPart.length(), 40 - suffix.length() - 1);
        return localPart.substring(0, localPartLength) + "-" + suffix;
    }

    @Transactional(readOnly = true)
    public AuthUser getCurrentUser(UUID userId) {
        return users.findById(userId).orElse(null);
    }
}