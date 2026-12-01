package com.teachme.education.service;

import com.teachme.education.domain.Assignment;
import com.teachme.education.domain.AssignmentSubmission;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.AssignmentRepository;
import com.teachme.education.repository.AssignmentSubmissionRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.storage.EducationFileStorage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AssignmentServiceTest {
    private static final Instant NOW = Instant.parse("2026-11-30T12:00:00Z");
    private final AssignmentRepository assignments = mock(AssignmentRepository.class);
    private final AssignmentSubmissionRepository submissions = mock(AssignmentSubmissionRepository.class);
    private final SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
    private final EducationFileStorage fileStorage = mock(EducationFileStorage.class);
    private final AuditService audit = mock(AuditService.class);
    private final AssignmentService service = new AssignmentService(assignments, submissions, schoolClasses, profiles,
            authorization, fileStorage, audit, Clock.fixed(NOW, ZoneOffset.UTC));
    private final UUID studentId = UUID.randomUUID();
    private final UUID adminId = UUID.randomUUID();
    private final UUID assignmentId = UUID.randomUUID();
    private final Jwt studentIdentity = identity(studentId);
    private final Jwt adminIdentity = identity(adminId);
    private final Assignment assignment = Assignment.create(assignmentId, "class-1", "Travail maison", "Mathématiques",
            "Résolvez les exercices et joignez votre travail.", NOW.plusSeconds(3600), 20, adminId, NOW);
    private SchoolClass schoolClass;

    @BeforeEach
    void setUp() {
        schoolClass = mock(SchoolClass.class);
        when(schoolClass.getId()).thenReturn("class-1");
        when(schoolClass.getNom()).thenReturn("6e A");
        when(schoolClasses.findById("class-1")).thenReturn(Optional.of(schoolClass));
        when(authorization.currentAuthorization(studentId))
                .thenReturn(new AuthAuthorizationClient.Authorization(studentId, "ELEV", "VALIDE"));
        when(profiles.findById(studentId)).thenReturn(Optional.of(StudentProfile.register(studentId, "Élève Test", "class-1", NOW)));
    }

    @Test
    void studentCanUploadPrivateTextSubmissionBeforeDeadline() {
        when(assignments.findForUpdate(assignmentId)).thenReturn(Optional.of(assignment));
        when(submissions.findForUpdateByAssignmentAndStudent(assignmentId, studentId)).thenReturn(Optional.empty());
        when(fileStorage.store(eq("assignment-submissions/" + assignmentId), any(UUID.class), eq(".txt"), any(byte[].class)))
                .thenReturn("assignment-submissions/test/abc.txt");
        when(submissions.save(any(AssignmentSubmission.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.submit(studentIdentity, assignmentId, "copie.txt", "Réponses".getBytes(java.nio.charset.StandardCharsets.UTF_8));

        assertEquals("6e A", result.classeNom());
        assertEquals("copie.txt", result.mySubmission().fileName());
        assertNull(result.mySubmission().score());
        assertEquals("/api/assignments/" + assignmentId + "/submissions/file", result.mySubmission().downloadUrl());
        verify(submissions).save(any(AssignmentSubmission.class));
    }

    @Test
    void rejectsSubmissionAfterDeadlineWithoutStoringFile() {
        Assignment expired = Assignment.create(assignmentId, "class-1", "Travail maison", "Mathématiques",
                "Résolvez les exercices et joignez votre travail.", NOW.minusSeconds(1), 20, adminId, NOW);
        when(assignments.findForUpdate(assignmentId)).thenReturn(Optional.of(expired));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.submit(studentIdentity, assignmentId, "copie.txt", "Réponses".getBytes()));

        assertEquals(400, exception.getStatusCode().value());
        verify(fileStorage, never()).store(any(), any(), any(), any());
        verify(submissions, never()).save(any());
    }

    @Test
    void rejectsUnsupportedSubmissionFile() {
        when(assignments.findForUpdate(assignmentId)).thenReturn(Optional.of(assignment));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.submit(studentIdentity, assignmentId, "script.exe", new byte[]{1, 2, 3}));

        assertEquals(400, exception.getStatusCode().value());
        verify(fileStorage, never()).store(any(), any(), any(), any());
    }

    @Test
    void cannotSubmitAnAssignmentForAnotherClass() {
        Assignment otherClassAssignment = Assignment.create(assignmentId, "class-2", "Travail maison", "Mathématiques",
                "Résolvez les exercices et joignez votre travail.", NOW.plusSeconds(3600), 20, adminId, NOW);
        when(assignments.findForUpdate(assignmentId)).thenReturn(Optional.of(otherClassAssignment));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.submit(studentIdentity, assignmentId, "copie.txt", "Réponses".getBytes()));

        assertEquals(404, exception.getStatusCode().value());
        verify(fileStorage, never()).store(any(), any(), any(), any());
    }

    @Test
    void replacingSubmissionResetsItsGrade() {
        AssignmentSubmission existing = AssignmentSubmission.create(UUID.randomUUID(), assignmentId, studentId,
                "ancienne-copie.txt", "text/plain; charset=UTF-8", 20, "assignment-submissions/old.txt", NOW.minusSeconds(30));
        existing.grade(18, "À corriger", adminId, NOW.minusSeconds(10));
        when(assignments.findForUpdate(assignmentId)).thenReturn(Optional.of(assignment));
        when(submissions.findForUpdateByAssignmentAndStudent(assignmentId, studentId)).thenReturn(Optional.of(existing));
        when(fileStorage.store(eq("assignment-submissions/" + assignmentId), eq(existing.getId()), eq(".txt"), any(byte[].class)))
                .thenReturn("assignment-submissions/new.txt");
        when(submissions.save(any(AssignmentSubmission.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.submit(studentIdentity, assignmentId, "nouvelle-copie.txt", "Nouvelles réponses".getBytes());

        assertEquals("nouvelle-copie.txt", result.mySubmission().fileName());
        assertNull(result.mySubmission().score());
        assertNull(result.mySubmission().feedback());
        verify(fileStorage).delete("assignment-submissions/old.txt");
    }

    @Test
    void superadminCanGradeSubmissionWithinAssignmentScale() {
        AssignmentSubmission submission = AssignmentSubmission.create(UUID.randomUUID(), assignmentId, studentId,
                "copie.pdf", "application/pdf", 100, "assignment-submissions/copie.pdf", NOW.minusSeconds(30));
        when(authorization.currentAuthorization(adminId))
                .thenReturn(new AuthAuthorizationClient.Authorization(adminId, "SUPERADMIN", "VALIDE"));
        when(submissions.findForUpdate(submission.getId())).thenReturn(Optional.of(submission));
        when(assignments.findById(assignmentId)).thenReturn(Optional.of(assignment));
        when(profiles.findById(studentId)).thenReturn(Optional.of(StudentProfile.register(studentId, "Élève Test", "class-1", NOW)));

        var result = service.grade(adminIdentity, submission.getId(), 17, "Très bon travail.");

        assertEquals(17, result.score());
        assertEquals("Très bon travail.", result.feedback());
        assertEquals(adminId, submission.getGradedBy());
        verify(submissions).save(submission);
    }

    @Test
    void rejectsGradeOutsideAssignmentScale() {
        AssignmentSubmission submission = AssignmentSubmission.create(UUID.randomUUID(), assignmentId, studentId,
                "copie.pdf", "application/pdf", 100, "assignment-submissions/copie.pdf", NOW.minusSeconds(30));
        when(authorization.currentAuthorization(adminId))
                .thenReturn(new AuthAuthorizationClient.Authorization(adminId, "SUPERADMIN", "VALIDE"));
        when(submissions.findForUpdate(submission.getId())).thenReturn(Optional.of(submission));
        when(assignments.findById(assignmentId)).thenReturn(Optional.of(assignment));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.grade(adminIdentity, submission.getId(), 21, "Note invalide"));

        assertEquals(400, exception.getStatusCode().value());
        assertNull(submission.getScore());
        verify(submissions, never()).save(any());
    }

    private Jwt identity(UUID userId) {
        return Jwt.withTokenValue("token").header("alg", "none").subject(userId.toString()).build();
    }
}