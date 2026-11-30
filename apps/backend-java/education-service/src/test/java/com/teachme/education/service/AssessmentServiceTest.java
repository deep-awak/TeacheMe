package com.teachme.education.service;

import com.teachme.education.domain.Assessment;
import com.teachme.education.domain.AssessmentAttempt;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.AssessmentAttemptRepository;
import com.teachme.education.repository.AssessmentRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AssessmentServiceTest {
    private static final Instant NOW = Instant.parse("2026-11-30T12:00:00Z");
    private final AssessmentRepository assessments = mock(AssessmentRepository.class);
    private final AssessmentAttemptRepository attempts = mock(AssessmentAttemptRepository.class);
    private final SchoolClassRepository schoolClasses = mock(SchoolClassRepository.class);
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
    private final AuditService audit = mock(AuditService.class);
    private final AssessmentService service = new AssessmentService(
            assessments, attempts, schoolClasses, profiles, authorization, audit,
            Clock.fixed(NOW, ZoneOffset.UTC)
    );
    private final UUID userId = UUID.randomUUID();
    private final Jwt identity = Jwt.withTokenValue("token").header("alg", "none").subject(userId.toString()).build();
    private final Assessment assessment = Assessment.create(
            "assessment-1", "class-1", "Évaluation", "Mathématiques", "Consigne de test suffisante.",
            NOW.minusSeconds(60), NOW.plusSeconds(600),
            List.of(new Assessment.Question("2 + 2 ?", List.of("3", "4"), 1)), UUID.randomUUID(), NOW
    );
    private SchoolClass schoolClass;

    @BeforeEach
    void setUp() {
        schoolClass = mock(SchoolClass.class);
        when(schoolClass.getNom()).thenReturn("6e A");
        when(schoolClasses.findById("class-1")).thenReturn(Optional.of(schoolClass));
        when(authorization.currentAuthorization(userId))
                .thenReturn(new AuthAuthorizationClient.Authorization(userId, "ELEV", "VALIDE"));
        when(profiles.findById(userId)).thenReturn(Optional.of(
                StudentProfile.register(userId, "Élève", "class-1", NOW)
        ));
    }

    @Test
    void exposesQuestionsOnlyWhileOpenAndBeforeAttempt() {
        when(assessments.findAllByClassIdOrderByStartsAtAsc("class-1")).thenReturn(List.of(assessment));
        when(attempts.findByAssessmentIdAndUserId("assessment-1", userId)).thenReturn(Optional.empty());

        var result = service.listForCurrentClass(identity).getFirst();

        assertEquals("6e A", result.classeNom());
        assertEquals(1, result.questions().size());
        assertEquals(List.of("3", "4"), result.questions().getFirst().options());
    }

    @Test
    void submissionCalculatesScoreAndDoesNotReturnQuestions() {
        when(assessments.findForUpdate("assessment-1")).thenReturn(Optional.of(assessment));
        when(attempts.existsByAssessmentIdAndUserId("assessment-1", userId)).thenReturn(false);
        when(attempts.save(any(AssessmentAttempt.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(schoolClasses.findById("class-1")).thenReturn(Optional.of(schoolClass));

        var result = service.submit(identity, "assessment-1", List.of(1));

        assertEquals(1, result.myAttempt().score());
        assertEquals(1, result.myAttempt().total());
        assertEquals(List.of(), result.questions());
        verify(attempts).save(any(AssessmentAttempt.class));
    }

    @Test
    void rejectsDuplicateAttempts() {
        when(assessments.findForUpdate("assessment-1")).thenReturn(Optional.of(assessment));
        when(attempts.existsByAssessmentIdAndUserId("assessment-1", userId)).thenReturn(true);

        assertThrows(ResponseStatusException.class,
                () -> service.submit(identity, "assessment-1", List.of(1)));

        verify(attempts, never()).save(any(AssessmentAttempt.class));
    }

    @Test
    void doesNotRevealQuestionsAfterTheAssessmentCloses() {
        Assessment closedAssessment = Assessment.create(
                "assessment-2", "class-1", "Évaluation", "Mathématiques", "Consigne de test suffisante.",
                NOW.minusSeconds(600), NOW.minusSeconds(60), assessment.getQuestions(), UUID.randomUUID(), NOW
        );
        when(assessments.findAllByClassIdOrderByStartsAtAsc("class-1")).thenReturn(List.of(closedAssessment));
        when(attempts.findByAssessmentIdAndUserId("assessment-2", userId)).thenReturn(Optional.empty());

        var result = service.listForCurrentClass(identity).getFirst();

        assertEquals(List.of(), result.questions());
    }
}