package com.teachme.education.service;

import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudentProfileServiceTest {
    @Test
    void registersProfileOnlyForAnExistingClassWithConsent() {
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        SchoolClass schoolClass = SchoolClass.create("Classe de 6e", "Collège", "classe de 6e", "collège");
        UUID userId = UUID.randomUUID();
        when(schoolClasses.findById(schoolClass.getId())).thenReturn(Optional.of(schoolClass));
        when(profiles.findById(userId)).thenReturn(Optional.empty());
        when(profiles.save(any(StudentProfile.class))).thenAnswer(invocation -> invocation.getArgument(0));
        StudentProfileService service = new StudentProfileService(profiles, schoolClasses, authorization, mock(AuditService.class));

        StudentProfile profile = service.register(userId, "Student Name", schoolClass.getId(), true);

        assertEquals(userId, profile.getUserId());
        assertEquals(schoolClass.getId(), profile.getClassId());
        assertNotNull(profile.getGuardianConsentAt());
        verify(profiles).save(any(StudentProfile.class));
    }

    @Test
    void refusesToCreateProfileWithoutConsent() {
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        StudentProfileService service = new StudentProfileService(profiles, schoolClasses, authorization, mock(AuditService.class));

        assertThrows(ResponseStatusException.class,
                () -> service.register(UUID.randomUUID(), "Student Name", "cls-1", false));
    }

    @Test
    void preventsStudentFromMovingTheirProfileToAnotherClass() {
        StudentProfileRepository profiles = mock(StudentProfileRepository.class);
        SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
        AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
        UUID userId = UUID.randomUUID();
        SchoolClass currentClass = SchoolClass.create("Classe A", "Collège", "classe a", "collège");
        SchoolClass requestedClass = SchoolClass.create("Classe B", "Collège", "classe b", "collège");
        StudentProfile profile = StudentProfile.register(userId, "Student Name", currentClass.getId(), java.time.Instant.now());
        Jwt identity = mock(Jwt.class);
        when(identity.getClaimAsString("status")).thenReturn("VALIDE");
        when(identity.getClaimAsString("role")).thenReturn("ETUDIANT_BENEFICIAIRE");
        when(authorization.currentAuthorization(userId)).thenReturn(
                new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_BENEFICIAIRE", "VALIDE")
        );
        when(schoolClasses.findById(requestedClass.getId())).thenReturn(Optional.of(requestedClass));
        when(profiles.findById(userId)).thenReturn(Optional.of(profile));
        StudentProfileService service = new StudentProfileService(profiles, schoolClasses, authorization, mock(AuditService.class));

        assertThrows(ResponseStatusException.class,
                () -> service.update(userId, identity, "Student Name", requestedClass.getId(), "", null));
    }
}