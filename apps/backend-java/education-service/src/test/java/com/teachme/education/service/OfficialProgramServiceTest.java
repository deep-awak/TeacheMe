package com.teachme.education.service;

import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramPlan;
import com.teachme.education.domain.OfficialProgramQuiz;
import com.teachme.education.domain.OfficialProgramSection;
import com.teachme.education.domain.ProfileBadge;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.domain.LearningProgress;
import com.teachme.education.repository.LearningProgressRepository;
import com.teachme.education.repository.OfficialProgramChunkRepository;
import com.teachme.education.repository.OfficialProgramRepository;
import com.teachme.education.repository.ProfileBadgeRepository;
import com.teachme.education.repository.StudentProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OfficialProgramServiceTest {
    private final OfficialProgramRepository programs = mock(OfficialProgramRepository.class);
    private final OfficialProgramChunkRepository chunks = mock(OfficialProgramChunkRepository.class);
    private final StudentProfileRepository profiles = mock(StudentProfileRepository.class);
    private final LearningProgressRepository progressRepository = mock(LearningProgressRepository.class);
    private final ProfileBadgeRepository badges = mock(ProfileBadgeRepository.class);
    private final AuthAuthorizationClient authorization = mock(AuthAuthorizationClient.class);
    private final AuditService audit = mock(AuditService.class);
    private final OfficialProgramLearningService service = new OfficialProgramLearningService(
            programs, profiles, progressRepository, badges, chunks, authorization, audit
    );

    private final UUID userId = UUID.randomUUID();
    private final Jwt identity = mock(Jwt.class);
    private final SchoolClass schoolClass = SchoolClass.create("6e", "Collège", "6e", "collège");
    private final StudentProfile profile = StudentProfile.register(userId, "Élève TeachMe", schoolClass.getId(), java.time.Instant.now());
    private final OfficialProgram program = createPublishedProgram();
    private final LearningProgress progress = LearningProgress.start(userId, program);

    @BeforeEach
    void setUp() {
        when(identity.getSubject()).thenReturn(userId.toString());
        when(authorization.currentAuthorization(userId)).thenReturn(
                new AuthAuthorizationClient.Authorization(userId, "ETUDIANT_BENEFICIAIRE", "VALIDE")
        );
        when(profiles.findById(userId)).thenReturn(Optional.of(profile));
        when(programs.findById(program.getId())).thenReturn(Optional.of(program));
        when(progressRepository.findForUpdate(userId, program.getId())).thenReturn(Optional.of(progress));
        when(progressRepository.save(progress)).thenReturn(progress);
        progress.replaceChapter(0, progress.getChapters().getFirst().withPretest(true));
    }

    @Test
    void completingAChapterAwardsXpOnlyOnce() {
        var firstSubmission = service.submitQuiz(identity, program.getId(), "chapter-1", List.of(0), "notes");
        var repeatedSubmission = service.submitQuiz(identity, program.getId(), "chapter-1", List.of(0), "updated notes");

        assertEquals(60, firstSubmission.progress().xp());
        assertEquals(60, repeatedSubmission.progress().xp());
        assertEquals(60, repeatedSubmission.progress().chapters().getFirst().xpEarned());
        verify(badges, times(1)).save(any(ProfileBadge.class));
    }

    @Test
    void failedQuizDoesNotChangeProgressOrAwardXp() {
        assertThrows(ResponseStatusException.class,
                () -> service.submitQuiz(identity, program.getId(), "chapter-1", List.of(1), ""));

        assertEquals(0, progress.getXp());
        verify(progressRepository, never()).save(any(LearningProgress.class));
        verify(badges, never()).save(any(ProfileBadge.class));
    }

    private OfficialProgram createPublishedProgram() {
        OfficialProgram created = OfficialProgram.pending("official-test", schoolClass, null, "programme.pdf", null);
        OfficialProgramQuiz question = new OfficialProgramQuiz("Question de test", List.of("correct", "incorrect"), 0);
        created.analyze(new OfficialProgramPlan("Test", "", List.of(new OfficialProgramSection(
                "chapter-1", "Mathématiques", "Nombres", List.of("Compter"), "Résumé", "fractions",
                List.of(question), List.of(question), "https://youtube.com", null, null, null, null
        ))));
        created.validateForPublication();
        created.publish();
        return created;
    }
}