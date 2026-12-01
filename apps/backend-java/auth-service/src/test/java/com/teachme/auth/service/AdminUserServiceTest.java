package com.teachme.auth.service;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.domain.UserRole;
import com.teachme.auth.repository.AuthUserRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminUserServiceTest {
    @Test
    void preprovisionsOnlyPendingBeneficiaryAccountsAndCreatesTheirEducationProfile() {
        AuthUserRepository users = mock(AuthUserRepository.class);
        StudentProfileClient studentProfiles = mock(StudentProfileClient.class);
        when(users.findByEmailIgnoreCase("student@example.org")).thenReturn(Optional.empty());
        when(users.findByIdentifiant("student-1")).thenReturn(Optional.empty());
        when(users.save(any(AuthUser.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AdminUserService service = new AdminUserService(users, studentProfiles);

        AuthUser user = service.createBeneficiary(new AdminUserService.CreateBeneficiaryRequest(
                "student-1", "Student@Example.org", "Student Name", "cls-1", true
        ));

        assertEquals(UserRole.ETUDIANT_BENEFICIAIRE, user.getRole());
        assertEquals(AccountStatus.EN_ATTENTE, user.getAccountStatus());
        assertFalse(user.isEmailVerified());
        verify(studentProfiles).createRegistrationProfile(
                user.getId(),
                new StudentRegistrationDetails("Student Name", "cls-1", true)
        );
    }
}