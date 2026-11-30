package com.teachme.education.service;

import com.teachme.education.domain.LearningChapterProgress;
import com.teachme.education.domain.LearningProgress;
import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramChunk;
import com.teachme.education.domain.OfficialProgramQuiz;
import com.teachme.education.domain.OfficialProgramSection;
import com.teachme.education.domain.ProfileBadge;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.LearningLeaderboardEntry;
import com.teachme.education.dto.LearningProgressResponse;
import com.teachme.education.dto.ProfileBadgeResponse;
import com.teachme.education.repository.LearningProgressRepository;
import com.teachme.education.repository.OfficialProgramChunkRepository;
import com.teachme.education.repository.OfficialProgramRepository;
import com.teachme.education.repository.ProfileBadgeRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OfficialProgramLearningService {
    private final OfficialProgramRepository programs;
    private final StudentProfileRepository profiles;
    private final LearningProgressRepository progressRepository;
    private final ProfileBadgeRepository badges;
    private final OfficialProgramChunkRepository chunks;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;

    @Transactional
    public LearningData getProgress(Jwt identity, String programId) {
        StudentAccess student = requireStudent(identity);
        OfficialProgram program = publishedForClass(programId, student.classId());
        LearningProgress progress = progressRepository.findByUserIdAndProgramId(student.userId(), programId).orElse(null);
        if (progress == null) {
            OfficialProgram lockedProgram = programs.findForUpdate(programId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Programme officiel introuvable."));
            if (!"PUBLIEE".equals(lockedProgram.getPublicationStatus())
                    || !lockedProgram.getClassId().equals(student.classId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce programme n’est pas publié pour votre classe.");
            }
            progress = progressRepository.findByUserIdAndProgramId(student.userId(), programId)
                    .orElseGet(() -> progressRepository.saveAndFlush(LearningProgress.start(student.userId(), lockedProgram)));
            audit.record(student.userId(), "LEARNING_PROGRESS_STARTED", "official_program", programId, "");
        }
        return new LearningData(LearningProgressResponse.from(progress), leaderboard(program, student.classId()));
    }

    @Transactional
    public QuizResult submitPretest(Jwt identity, String programId, String chapterId, List<Integer> answers) {
        StudentAccess student = requireStudent(identity);
        OfficialProgram program = publishedForClass(programId, student.classId());
        QuizResult result = updateQuizProgress(student.userId(), program, findSection(program, chapterId), answers, null, true);
        audit.record(student.userId(), "LEARNING_PRETEST_SUBMITTED", "official_program_chapter", chapterId, programId);
        return result;
    }

    @Transactional
    public QuizResult submitQuiz(Jwt identity, String programId, String chapterId, List<Integer> answers, String notes) {
        StudentAccess student = requireStudent(identity);
        OfficialProgram program = publishedForClass(programId, student.classId());
        QuizResult result = updateQuizProgress(student.userId(), program, findSection(program, chapterId), answers, notes, false);
        audit.record(student.userId(), "LEARNING_QUIZ_SUBMITTED", "official_program_chapter", chapterId, programId);
        return result;
    }

    @Transactional
    public LearningProgressResponse saveNotes(Jwt identity, String programId, String chapterId, String notes) {
        StudentAccess student = requireStudent(identity);
        publishedForClass(programId, student.classId());
        LearningProgress progress = progressRepository.findForUpdate(student.userId(), programId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initialisez d’abord votre progression."));
        int index = chapterIndex(progress, chapterId);
        LearningChapterProgress chapter = progress.getChapters().get(index);
        progress.replaceChapter(index, chapter.withNotes(sanitizeNotes(notes)));
        LearningProgress saved = progressRepository.save(progress);
        audit.record(student.userId(), "LEARNING_NOTES_UPDATED", "official_program_chapter", chapterId, programId);
        return LearningProgressResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OfficialProgramChunkResponse> searchContext(String classId, String subject, String query, Jwt identity) {
        StudentAccess student = requireStudent(identity);
        if (!student.classId().equals(classId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne pouvez consulter que les ressources de votre classe.");
        }
        OfficialProgram publishedProgram = programs.findByClassIdAndPublicationStatus(classId, "PUBLIEE")
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun programme officiel n’est publié pour cette classe."));
        String normalizedSubject = subject == null ? null
                : subject.trim().substring(0, Math.min(100, subject.trim().length())).toLowerCase(Locale.ROOT);
        String safeQuery = query == null ? "" : query.substring(0, Math.min(200, query.length()));
        String needle = ((subject == null ? "" : subject) + " " + safeQuery).trim().toLowerCase(Locale.ROOT);
        return chunks.findAllByProgramId(publishedProgram.getId()).stream()
                .filter(chunk -> chunk.getClassId().equals(classId))
                .filter(chunk -> normalizedSubject == null || normalizedSubject.isBlank() || chunk.getSubject() == null
                        || chunk.getSubject().toLowerCase(Locale.ROOT).contains(normalizedSubject))
                .map(chunk -> new ScoredChunk(chunk, relevance(chunk.getContent(), needle)))
                .filter(scored -> scored.score() > 0)
                .sorted(Comparator.comparingInt(ScoredChunk::score).reversed())
                .limit(8)
                .map(scored -> OfficialProgramChunkResponse.from(scored.chunk()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProfileBadgeResponse> profileBadges(Jwt identity) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour consulter le profil d’apprentissage.");
        }
        return badges.findAllByUserIdOrderByEarnedAtDesc(userId).stream().map(ProfileBadgeResponse::from).toList();
    }

    private QuizResult updateQuizProgress(
            UUID userId,
            OfficialProgram program,
            OfficialProgramSection section,
            List<Integer> answers,
            String notes,
            boolean pretest
    ) {
        List<OfficialProgramQuiz> questions = pretest ? section.pretest() : section.quiz();
        if (questions.isEmpty() || answers == null || answers.size() != questions.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    pretest ? "Le pré-test de ce chapitre est incomplet." : "Le quiz de ce chapitre est incomplet.");
        }
        int score = score(questions, answers);
        boolean passed = score >= 60;
        LearningProgress progress = progressRepository.findForUpdate(userId, program.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Initialisez d’abord votre progression."));
        int index = chapterIndex(progress, section.id());
        LearningChapterProgress chapter = progress.getChapters().get(index);
        if (index > 0 && !"TERMINE".equals(progress.getChapters().get(index - 1).status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Terminez le chapitre précédent avant ce pré-test.");
        }
        if (pretest) {
            if ("TERMINE".equals(chapter.status())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce chapitre est déjà terminé.");
            }
            progress.replaceChapter(index, chapter.withPretest(passed));
            return new QuizResult(LearningProgressResponse.from(progressRepository.save(progress)), score, passed);
        }
        if (!chapter.pretestPassed()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Passez le pré-test avant le quiz du chapitre.");
        }
        if (!passed) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Score insuffisant. Vous devez obtenir au moins 60 %.");
        }

        boolean alreadyCompleted = "TERMINE".equals(chapter.status());
        int earnedXp = alreadyCompleted ? chapter.xpEarned() : 20 + Math.max(0, score - 60);
        progress.replaceChapter(index, chapter.complete(score, earnedXp, sanitizeNotes(notes), Instant.now()));
        if (!alreadyCompleted) {
            progress.addXp(earnedXp, LocalDate.now().with(DayOfWeek.MONDAY).toString());
            if (index + 1 < progress.getChapters().size()) {
                progress.replaceChapter(index + 1, progress.getChapters().get(index + 1).unlock());
            }
            if (!badges.existsByUserIdAndCode(userId, "FIRST_OFFICIAL_CHAPTER")) {
                badges.save(ProfileBadge.firstOfficialChapter(userId));
            }
        }
        return new QuizResult(LearningProgressResponse.from(progressRepository.save(progress)), score, true);
    }

    private List<LearningLeaderboardEntry> leaderboard(OfficialProgram program, String classId) {
        List<UUID> userIds = profiles.findAllByClassId(classId).stream().map(StudentProfile::getUserId).toList();
        List<AuthAuthorizationClient.UserSummary> userSummaries = new ArrayList<>();
        for (int start = 0; start < userIds.size(); start += 100) {
            userSummaries.addAll(authorization.userSummaries(userIds.subList(start, Math.min(start + 100, userIds.size()))));
        }
        Map<UUID, AuthAuthorizationClient.UserSummary> summaries = userSummaries.stream()
                .filter(user -> "VALIDE".equals(user.status()) && !"SUPERADMIN".equals(user.role()))
                .collect(Collectors.toMap(AuthAuthorizationClient.UserSummary::userId, user -> user));
        Map<UUID, LearningProgress> progressByUser = progressRepository.findAllByProgramIdOrderByWeeklyXpDesc(program.getId())
                .stream().collect(Collectors.toMap(LearningProgress::getUserId, item -> item, (first, ignored) -> first));
        return summaries.values().stream()
                .map(user -> {
                    LearningProgress progress = progressByUser.get(user.userId());
                    int xp = progress == null ? 0 : progress.getXp();
                    int weeklyXp = progress == null ? 0 : progress.getWeeklyXp();
                    String league = progress == null ? "BRONZE" : progress.getLeague();
                    return new LearningLeaderboardEntry(user.userId(), user.nomComplet(), user.identifiant(), xp, weeklyXp, league);
                })
                .sorted(Comparator.comparingInt(LearningLeaderboardEntry::weeklyXp).reversed()
                        .thenComparing(LearningLeaderboardEntry::nomComplet, String.CASE_INSENSITIVE_ORDER))
                .limit(20)
                .toList();
    }

    private StudentAccess requireStudent(Jwt identity) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || "SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette fonctionnalité est réservée aux étudiants dont le compte est validé.");
        }
        StudentProfile profile = profiles.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Profil étudiant introuvable."));
        return new StudentAccess(userId, profile.getClassId());
    }

    private OfficialProgram publishedForClass(String programId, String classId) {
        OfficialProgram program = programs.findById(programId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Programme officiel introuvable."));
        if (!"PUBLIEE".equals(program.getPublicationStatus()) || !program.getClassId().equals(classId) || program.getPlan() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce programme n’est pas publié pour votre classe.");
        }
        return program;
    }

    private OfficialProgramSection findSection(OfficialProgram program, String chapterId) {
        return program.getPlan().sections().stream().filter(section -> section.id().equals(chapterId)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chapitre introuvable."));
    }

    private int chapterIndex(LearningProgress progress, String chapterId) {
        for (int index = 0; index < progress.getChapters().size(); index++) {
            if (progress.getChapters().get(index).chapterId().equals(chapterId)) {
                return index;
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chapitre introuvable.");
    }

    private int score(List<OfficialProgramQuiz> questions, List<Integer> answers) {
        int correct = 0;
        for (int index = 0; index < questions.size(); index++) {
            Integer answer = answers.get(index);
            if (answer != null && answer == questions.get(index).correctIndex()) correct++;
        }
        return Math.round(correct * 100f / questions.size());
    }

    private String sanitizeNotes(String notes) {
        return notes == null ? "" : notes.trim().substring(0, Math.min(4000, notes.trim().length()));
    }

    private int relevance(String content, String query) {
        if (query.isBlank()) return 0;
        String normalizedContent = normalize(content).toLowerCase(Locale.ROOT);
        int score = 0;
        for (String token : normalize(query).toLowerCase(Locale.ROOT).split("\\s+")) {
            if (token.length() < 2) continue;
            int position = 0;
            while ((position = normalizedContent.indexOf(token, position)) >= 0) {
                score++;
                position += token.length();
            }
        }
        return score;
    }

    private String normalize(String value) {
        return java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFKD)
                .replaceAll("\\p{M}", "").toUpperCase(Locale.ROOT);
    }

    public record LearningData(LearningProgressResponse progress, List<LearningLeaderboardEntry> leaderboard) {
    }

    public record QuizResult(LearningProgressResponse progress, int score, boolean passed) {
    }

    public record OfficialProgramChunkResponse(
            String id,
            String programId,
            String classeId,
            String classeNom,
            String niveau,
            String matiere,
            String content
    ) {
        private static OfficialProgramChunkResponse from(OfficialProgramChunk chunk) {
            return new OfficialProgramChunkResponse(chunk.getId(), chunk.getProgramId(), chunk.getClassId(),
                    chunk.getClassName(), chunk.getLevel(), chunk.getSubject(), chunk.getContent());
        }
    }

    private record StudentAccess(UUID userId, String classId) {
    }

    private record ScoredChunk(OfficialProgramChunk chunk, int score) {
    }
}