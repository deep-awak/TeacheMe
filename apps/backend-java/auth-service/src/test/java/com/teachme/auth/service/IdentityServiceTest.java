package com.teachme.auth.service;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.GoogleIdentity;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.domain.UserRole;
import com.teachme.auth.repository.AuthUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class IdentityServiceTest {
    private static final String INITIAL_ADMIN_EMAIL = "randriasolofo770@gmail.com";

    @Mock
    private AuthUserRepository users;

    private IdentityService identityService;

    @BeforeEach
    void setUp() {
        identityService = new IdentityService(users, INITIAL_ADMIN_EMAIL);
    }

    @Test
    void createsInitialSuperAdminForConfiguredVerifiedEmailWithoutStudentRegistration() {
        when(users.findByGoogleSubject("admin-google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(INITIAL_ADMIN_EMAIL)).thenReturn(Optional.empty());
        when(users.existsByRole(UserRole.SUPERADMIN)).thenReturn(false);
        when(users.save(any(AuthUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AuthUser user = identityService.authenticate(
                new GoogleIdentity("admin-google-sub", "Randriasolofo770@Gmail.com", "Initial Admin", true),
                null
        );

        assertEquals(INITIAL_ADMIN_EMAIL, user.getEmail());
        assertEquals(UserRole.SUPERADMIN, user.getRole());
        assertEquals(AccountStatus.VALIDE, user.getAccountStatus());
        assertEquals("Initial Admin", user.getFullName());
        verify(users).save(user);
    }

    @Test
    void promotesConfiguredExistingAccountOnlyWhenNoSuperAdminExists() {
        AuthUser existing = AuthUser.pendingStudent(
                UUID.randomUUID(), null, INITIAL_ADMIN_EMAIL, "initial-admin", "Initial Admin"
        );
        when(users.findByGoogleSubject("admin-google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(INITIAL_ADMIN_EMAIL)).thenReturn(Optional.of(existing));
        when(users.existsByRole(UserRole.SUPERADMIN)).thenReturn(false);
        when(users.save(existing)).thenReturn(existing);

        AuthUser user = identityService.authenticate(
                new GoogleIdentity("admin-google-sub", INITIAL_ADMIN_EMAIL, "Initial Admin", true),
                null
        );

        assertEquals(UserRole.SUPERADMIN, user.getRole());
        assertEquals(AccountStatus.VALIDE, user.getAccountStatus());
        verify(users).save(existing);
    }

    @Test
    void doesNotBootstrapAnotherAdminWhenOneAlreadyExists() {
        when(users.findByGoogleSubject("admin-google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(INITIAL_ADMIN_EMAIL)).thenReturn(Optional.empty());
        when(users.existsByRole(UserRole.SUPERADMIN)).thenReturn(true);

        assertThrows(RegistrationRequiredException.class, () -> identityService.authenticate(
                new GoogleIdentity("admin-google-sub", INITIAL_ADMIN_EMAIL, "Initial Admin", true),
                null
        ));

        verify(users, never()).save(any());
    }

    @Test
    void createsUnrecognizedGoogleIdentityAsPendingBeneficiaryStudent() {
        when(users.findByGoogleSubject("google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("new.student@example.org")).thenReturn(Optional.empty());
        when(users.save(any(AuthUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AuthUser user = identityService.authenticate(
                new GoogleIdentity("google-sub", "New.Student@example.org", "New Student", true),
                new StudentRegistrationDetails("New Student", "cls-abc", true)
        );

        assertNotNull(user.getId());
        assertEquals("new.student@example.org", user.getEmail());
        assertEquals(UserRole.ETUDIANT_BENEFICIAIRE, user.getRole());
        assertEquals(AccountStatus.EN_ATTENTE, user.getAccountStatus());
        assertEquals("New Student", user.getFullName());
    }

    @Test
    void linksExistingAccountOnlyWhenGoogleEmailIsVerifiedAndKeepsItsRole() {
        AuthUser existing = AuthUser.pendingStudent(
                UUID.randomUUID(), null, "student@example.org", "existing-student", "Student"
        );
        when(users.findByGoogleSubject("google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("student@example.org")).thenReturn(Optional.of(existing));
        when(users.save(existing)).thenReturn(existing);

        AuthUser user = identityService.authenticate(
                new GoogleIdentity("google-sub", "student@example.org", "Updated Google Name", true),
                null
        );

        assertEquals(existing.getId(), user.getId());
        assertEquals("google-sub", user.getGoogleSubject());
        assertEquals(UserRole.ETUDIANT_BENEFICIAIRE, user.getRole());
    }

    @Test
    void rejectsUnverifiedEmailWithoutLookingUpOrCreatingAnAccount() {
        assertThrows(IllegalArgumentException.class, () -> identityService.authenticate(
                new GoogleIdentity("google-sub", "student@example.org", "Student", false),
                new StudentRegistrationDetails("Student", "cls-abc", true)
        ));

        verify(users, never()).findByGoogleSubject(any());
        verify(users, never()).save(any());
    }

    @Test
    void doesNotRegisterAnUnknownEmailFromTheLoginFlow() {
        when(users.findByGoogleSubject("google-sub")).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase("new.student@example.org")).thenReturn(Optional.empty());

        assertThrows(RegistrationRequiredException.class, () -> identityService.authenticate(
                new GoogleIdentity("google-sub", "new.student@example.org", "New Student", true),
                null
        ));

        verify(users, never()).save(any());
    }
}