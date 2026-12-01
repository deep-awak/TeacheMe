package com.teachme.education.service;

import com.teachme.education.domain.Course;
import com.teachme.education.domain.CourseQuizQuestion;
import com.teachme.education.domain.LearningChapterProgress;
import com.teachme.education.domain.LearningProgress;
import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramChunk;
import com.teachme.education.domain.OfficialProgramPlan;
import com.teachme.education.domain.OfficialProgramQuiz;
import com.teachme.education.domain.OfficialProgramSection;
import com.teachme.education.domain.ProfileBadge;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.LearningLeaderboardEntry;
import com.teachme.education.dto.LearningProgressResponse;
import com.teachme.education.dto.OfficialProgramResponse;
import com.teachme.education.dto.ProfileBadgeResponse;
import com.teachme.education.repository.CourseRepository;
import com.teachme.education.repository.LearningProgressRepository;
import com.teachme.education.repository.OfficialProgramChunkRepository;
import com.teachme.education.repository.OfficialProgramRepository;
import com.teachme.education.repository.ProfileBadgeRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.storage.EducationFileStorage;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OfficialProgramService {
    public static final String OFFICIAL_PROGRAM_SOURCE =
            "https://www.education.gov.mg/repartition-annuelle-du-programme-scolaire/";
    private static final long MAX_SOURCE_PAGE_BYTES = 5L * 1024 * 1024;
    private static final int MAX_REDIRECTS = 3;
    private static final Pattern PDF_LINK = Pattern.compile(
            "<a\\b[^>]*href=[\\\"']([^\\\"']+)[\\\"'][^>]*>(.*?)</a>", Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    private final OfficialProgramRepository programs;
    private final OfficialProgramChunkRepository chunks;
    private final SchoolClassRepository schoolClasses;
    private final StudentProfileRepository profiles;
    private final CourseRepository courses;
    private final LearningProgressRepository progressRepository;
    private final ProfileBadgeRepository badges;
    private final AuthAuthorizationClient authorization;
    private final EducationFileStorage fileStorage;
    private final OfficialProgramPlanAnalyzer planAnalyzer;
    private final PlatformTransactionManager transactionManager;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public List<OfficialProgramResponse> listOfficialPrograms(Jwt identity) {
        requireSuperadmin(identity);
        return programs.findAllByOrderByUpdatedAtDesc().stream().map(OfficialProgramResponse::from).toList();
    }

    public List<OfficialProgramResponse> synchronizeOfficialPrograms(Jwt identity) {
        UUID adminId = requireSuperadmin(identity);
        byte[] sourcePage = fetchTrusted(URI.create(OFFICIAL_PROGRAM_SOURCE), MAX_SOURCE_PAGE_BYTES);
        String html = new String(sourcePage, StandardCharsets.UTF_8);
        Map<String, URI> detected = new LinkedHashMap<>();
        Matcher matcher = PDF_LINK.matcher(html);
        while (matcher.find()) {
            String href = decodeHtml(matcher.group(1));
            String label = stripHtml(decodeHtml(matcher.group(2)));
            if (!label.toUpperCase(Locale.ROOT).startsWith("REPARTITION") || !href.matches("(?i).*\\.pdf(?:$|[?#]).*")) {
                continue;
            }
            URI uri;
            try {
                uri = URI.create(OFFICIAL_PROGRAM_SOURCE).resolve(href);
                validateTrustedUri(uri);
            } catch (IllegalArgumentException exception) {
                continue;
            }
            SchoolClass schoolClass = matchSchoolClass(label + " " + href);
            if (schoolClass != null) {
                detected.putIfAbsent(schoolClass.getId(), uri);
            }
        }
        if (detected.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Aucun lien PDF REPARTITION-[CLASSE] reconnu n’a été trouvé sur le site du MEN.");
        }

        List<OfficialProgramResponse> results = new ArrayList<>();
        for (Map.Entry<String, URI> entry : detected.entrySet()) {
            SchoolClass schoolClass = schoolClasses.findById(entry.getKey()).orElseThrow();
            try {
                byte[] pdf = fetchTrusted(entry.getValue(), EducationFileStorage.MAX_OFFICIAL_PROGRAM_BYTES);
                results.add(OfficialProgramResponse.from(indexPdf(schoolClass, entry.getValue().toString(),
                        schoolClass.getNom() + ".pdf", pdf)));
            } catch (RuntimeException exception) {
                results.add(OfficialProgramResponse.from(recordImportError(schoolClass, entry.getValue().toString(), exception)));
            }
        }
        audit.record(adminId, "OFFICIAL_PROGRAMS_SYNCHRONIZED", "official_program", "", "programs=" + results.size());
        return List.copyOf(results);
    }

    public OfficialProgramResponse uploadOfficialProgram(Jwt identity, String classId, String fileName, byte[] pdf) {
        UUID adminId = requireSuperadmin(identity);
        SchoolClass schoolClass = schoolClasses.findById(classId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable."));
        validatePdf(pdf);
        String safeName = normalizeFileName(fileName, schoolClass.getNom() + ".pdf");
        OfficialProgram program = indexPdf(schoolClass, null, safeName, pdf);
        audit.record(adminId, "OFFICIAL_PROGRAM_UPLOADED", "official_program", program.getId(), classId);
        return OfficialProgramResponse.from(program);
    }

    public OfficialProgramResponse analyzeOfficialProgram(Jwt identity, String programId) {
        UUID adminId = requireSuperadmin(identity);
        OfficialProgram program = getProgram(programId);
        if (program.getStorageKey() == null || program.getStorageKey().isBlank()) {
            if (program.getSourceUrl() == null || program.getSourceUrl().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le PDF doit être téléchargé avant analyse.");
            }
            byte[] recovered = fetchTrusted(URI.create(program.getSourceUrl()), EducationFileStorage.MAX_OFFICIAL_PROGRAM_BYTES);
            program = indexPdf(schoolClasses.findById(program.getClassId()).orElseThrow(),
                    program.getSourceUrl(), program.getDownloadName(), recovered);
        }
        String text = extractText(fileStorage.read(program.getStorageKey()));
        OfficialProgramPlan plan;
        try {
            plan = planAnalyzer.analyze(program, text);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
        program.analyze(plan);
        OfficialProgram saved = programs.save(program);
        audit.record(adminId, "OFFICIAL_PROGRAM_ANALYZED", "official_program", programId, "");
        return OfficialProgramResponse.from(saved);
    }

    @Transactional
    public OfficialProgramResponse validateOfficialProgram(Jwt identity, String programId) {
        UUID adminId = requireSuperadmin(identity);
        OfficialProgram program = getProgram(programId);
        try {
            program.validateForPublication();
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
        OfficialProgram saved = programs.save(program);
        audit.record(adminId, "OFFICIAL_PROGRAM_VALIDATED", "official_program", programId, "");
        return OfficialProgramResponse.from(saved);
    }

    public OfficialProgramResponse publishOfficialProgram(Jwt identity, String programId) {
        requireSuperadmin(identity);
        return Objects.requireNonNull(new TransactionTemplate(transactionManager)
                .execute(status -> publishWithinTransaction(identity, programId)));
    }

    private OfficialProgramResponse publishWithinTransaction(Jwt identity, String programId) {
        OfficialProgram program = getProgram(programId);
        SchoolClass schoolClass = schoolClasses.findById(program.getClassId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "La classe liée au programme n’existe plus."));
        try {
            program.publish();
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }

        courses.deleteAll(courses.findAllByOfficialProgramId(program.getId()));
        String schoolYear = currentSchoolYear();
        List<Course> publishedCourses = new ArrayList<>();
        for (OfficialProgramSection section : program.getPlan().sections()) {
            String description = section.resume() + "\n" + section.objectifs().stream()
                    .map(objective -> "Objectif: " + objective).collect(Collectors.joining("\n"));
            Course course = Course.create(
                    section.chapitre(), section.matiere(), schoolClass.getId(), schoolYear, "LECON",
                    section.chapitre(), description.substring(0, Math.min(4000, description.length())),
                    UUID.fromString(identity.getSubject()), "Programme officiel MEN Madagascar", true,
                    section.videoId(), section.videoCredit(), section.illustration()
            );
            List<CourseQuizQuestion> quiz = section.quiz().stream()
                    .map(question -> new CourseQuizQuestion(question.question(), question.options(), question.correctIndex()))
                    .toList();
            course.attachOfficialSection(program.getId(), section.id(), quiz, section.videoId(),
                    section.youtubeSearchUrl(), section.videoTitle(), section.videoCredit(), section.videoDuration());
            publishedCourses.add(course);
        }
        courses.saveAll(publishedCourses);
        OfficialProgram saved = programs.save(program);
        audit.record(UUID.fromString(identity.getSubject()), "OFFICIAL_PROGRAM_PUBLISHED", "official_program", programId,
                "courses=" + publishedCourses.size());
        return OfficialProgramResponse.from(saved);
    }

    public SyncResult synchronizeAndPublishOfficialPrograms(Jwt identity) {
        requireSuperadmin(identity);
        List<OfficialProgramResponse> synchronizedPrograms = synchronizeOfficialPrograms(identity);
        List<OfficialProgramResponse> processed = new ArrayList<>();
        int publishedCount = 0;
        for (OfficialProgramResponse response : synchronizedPrograms) {
            if (!"INDEXE".equals(response.status())) {
                processed.add(response);
                continue;
            }
            try {
                OfficialProgramResponse current = analyzeOfficialProgram(identity, response.id());
                current = validateOfficialProgram(identity, current.id());
                current = publishOfficialProgram(identity, current.id());
                publishedCount++;
                processed.add(current);
            } catch (RuntimeException exception) {
                processed.add(OfficialProgramResponse.from(recordImportError(
                        schoolClasses.findById(response.classeId()).orElseThrow(), response.sourceUrl(), exception
                )));
            }
        }
        int courseCount = processed.stream()
                .filter(program -> "PUBLIEE".equals(program.publicationStatus()) && program.plan() != null)
                .mapToInt(program -> program.plan().sections().size())
                .sum();
        return new SyncResult(List.copyOf(processed), publishedCount, courseCount);
    }

    @Transactional(readOnly = true)
    public PublishedProgram getPublishedOfficialProgram(Jwt identity, String classId) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour consulter le programme.");
        }
        if (!"SUPERADMIN".equals(access.role())) {
            StudentProfile profile = profiles.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Profil étudiant introuvable."));
            if (!profile.getClassId().equals(classId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne pouvez consulter que le programme de votre classe.");
            }
        }
        OfficialProgram program = programs.findByClassIdAndPublicationStatus(classId, "PUBLIEE").orElse(null);
        return new PublishedProgram(program == null ? null : OfficialProgramResponse.from(program));
    }

    @Transactional(readOnly = true)
    public DownloadedProgram downloadOfficialProgram(Jwt identity, String programId) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour télécharger ce programme.");
        }
        OfficialProgram program = getProgram(programId);
        if (!"SUPERADMIN".equals(access.role())) {
            StudentProfile profile = profiles.findById(userId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Profil étudiant introuvable."));
            if (!"PUBLIEE".equals(program.getPublicationStatus()) || !profile.getClassId().equals(program.getClassId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul un programme publié pour votre classe peut être téléchargé.");
            }
        }
        if (program.getStorageKey() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Le PDF de ce programme est indisponible.");
        }
        return new DownloadedProgram(program.getDownloadName(), fileStorage.read(program.getStorageKey()));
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
            LearningProgressResponse response = LearningProgressResponse.from(progressRepository.save(progress));
            return new QuizResult(response, score, passed);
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

    private UUID requireSuperadmin(Jwt identity) {
        UUID userId = UUID.fromString(identity.getSubject());
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette action est réservée à l’administrateur.");
        }
        return userId;
    }

    private OfficialProgram publishedForClass(String programId, String classId) {
        OfficialProgram program = programs.findById(programId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Programme officiel introuvable."));
        if (!"PUBLIEE".equals(program.getPublicationStatus()) || !program.getClassId().equals(classId) || program.getPlan() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce programme n’est pas publié pour votre classe.");
        }
        return program;
    }

    private OfficialProgram getProgram(String programId) {
        return programs.findById(programId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Programme officiel introuvable."));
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

    private OfficialProgram indexPdf(SchoolClass schoolClass, String sourceUrl, String fileName, byte[] pdf) {
        validatePdf(pdf);
        String text = extractText(pdf);
        String programId = stableProgramId(schoolClass.getId());
        UUID fileId = UUID.nameUUIDFromBytes((programId + ":" + Instant.now()).getBytes(StandardCharsets.UTF_8));
        String storageKey = fileStorage.store("official-programs", fileId, ".pdf", pdf);
        List<String> pieces = splitForIndex(text);
        try {
            return Objects.requireNonNull(new TransactionTemplate(transactionManager).execute(status -> {
                OfficialProgram program = programs.findByClassId(schoolClass.getId())
                        .orElseGet(() -> OfficialProgram.pending(programId, schoolClass, sourceUrl, fileName, null));
                program.index(storageKey, fileName, sourceUrl, text.length(), pieces.size());
                OfficialProgram stored = programs.saveAndFlush(program);
                chunks.deleteAllByProgramId(stored.getId());
                List<OfficialProgramChunk> indexed = new ArrayList<>();
                for (String piece : pieces) {
                    indexed.add(OfficialProgramChunk.create("progchunk-" + UUID.randomUUID(), stored.getId(), schoolClass,
                            inferSubject(piece), piece));
                }
                chunks.saveAll(indexed);
                return stored;
            }));
        } catch (RuntimeException exception) {
            fileStorage.delete(storageKey);
            throw exception;
        }
    }

    private OfficialProgram recordImportError(SchoolClass schoolClass, String sourceUrl, RuntimeException exception) {
        String programId = stableProgramId(schoolClass.getId());
        OfficialProgram program = programs.findByClassId(schoolClass.getId())
                .orElseGet(() -> OfficialProgram.pending(programId, schoolClass, sourceUrl, schoolClass.getNom() + ".pdf", null));
        String message = exception instanceof ResponseStatusException response && response.getReason() != null
                ? response.getReason() : "Le programme officiel n’a pas pu être importé.";
        program.markError(message.substring(0, Math.min(500, message.length())));
        return programs.save(program);
    }

    private byte[] fetchTrusted(URI initialUri, long maxBytes) {
        URI uri = initialUri;
        for (int redirect = 0; redirect <= MAX_REDIRECTS; redirect++) {
            validateTrustedUri(uri);
            HttpRequest request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(45))
                    .header("User-Agent", "TeachMe-Education/1.0")
                    .GET().build();
            try {
                HttpResponse<InputStream> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofInputStream());
                int status = response.statusCode();
                if (status >= 300 && status < 400) {
                    try (InputStream ignored = response.body()) {
                        String location = response.headers().firstValue("Location")
                                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Redirection MEN invalide."));
                        if (redirect == MAX_REDIRECTS) {
                            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Trop de redirections sur la source officielle.");
                        }
                        uri = uri.resolve(location);
                    }
                    continue;
                }
                if (status < 200 || status >= 300) {
                    try (InputStream ignored = response.body()) {
                        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "La source officielle a répondu HTTP " + status + ".");
                    }
                }
                try (InputStream body = response.body()) {
                    byte[] bytes = body.readNBytes(Math.toIntExact(maxBytes + 1));
                    if (bytes.length > maxBytes) {
                        throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Le fichier source dépasse la taille maximale autorisée.");
                    }
                    return bytes;
                }
            } catch (IOException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Impossible de télécharger la source officielle.");
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Le téléchargement de la source officielle a été interrompu.");
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "La source officielle a dépassé le nombre de redirections autorisé.");
    }

    private void validateTrustedUri(URI uri) {
        String host = uri.getHost();
        if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null
                || !(host.equalsIgnoreCase("education.gov.mg") || host.equalsIgnoreCase("www.education.gov.mg"))
                || uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)) {
            throw new IllegalArgumentException("La source du programme n’est pas autorisée.");
        }
    }

    private void validatePdf(byte[] bytes) {
        if (bytes == null || bytes.length < 5 || bytes.length > EducationFileStorage.MAX_OFFICIAL_PROGRAM_BYTES
                || !new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("%PDF")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier fourni n’est pas un PDF valide ou dépasse 50 Mo.");
        }
    }

    private String extractText(byte[] pdfBytes) {
        validatePdf(pdfBytes);
        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            return new PDFTextStripper().getText(document).replace('\u0000', ' ').trim();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le contenu PDF ne peut pas être lu.");
        }
    }


    private List<String> splitForIndex(String text) {
        String normalized = text == null ? "" : text.replace('\r', '\n').replaceAll("[\\t ]+", " ")
                .replaceAll("\\n{3,}", "\n\n").trim();
        if (normalized.isBlank()) {
            return List.of();
        }
        List<String> pieces = new ArrayList<>();
        for (int start = 0; start < normalized.length(); start += 1800) {
            String piece = normalized.substring(start, Math.min(normalized.length(), start + 1800)).trim();
            if (!piece.isBlank()) {
                pieces.add(piece);
            }
        }
        return pieces;
    }

    private String inferSubject(String text) {
        String upper = normalize(text);
        if (upper.contains("MATHEMATIQUE")) return "Mathématiques";
        if (upper.contains("FRANCAIS")) return "Français";
        if (upper.contains("ANGLAIS")) return "Anglais";
        if (upper.contains("PHYSIQUE")) return "Physique";
        if (upper.contains("CHIMIE")) return "Chimie";
        if (upper.contains("SVT") || upper.contains("BIOLOGIE")) return "SVT";
        if (upper.contains("HISTOIRE")) return "Histoire";
        if (upper.contains("GEOGRAPHIE")) return "Géographie";
        if (upper.contains("ECONOMIE")) return "Économie";
        if (upper.contains("PHILOSOPHIE")) return "Philosophie";
        if (upper.contains("INFORMATIQUE")) return "Informatique";
        return "Autre";
    }


    private SchoolClass matchSchoolClass(String value) {
        String normalized = normalize(value).replaceAll("[^A-Z0-9]", "");
        String target = null;
        if (normalized.contains("11EME")) target = "CP";
        else if (normalized.contains("10EME")) target = "CE1";
        else if (normalized.contains("9EME")) target = "CE2";
        else if (normalized.contains("8EME")) target = "CM1";
        else if (normalized.contains("7EME")) target = "CM2";
        else if (normalized.contains("6EME")) target = "6e";
        else if (normalized.contains("5EME")) target = "5e";
        else if (normalized.contains("4EME")) target = "4e";
        else if (normalized.contains("3EME")) target = "3e";
        else if (normalized.contains("TERMINALE")) target = "Terminale";
        else if (normalized.contains("PREMIERE")) target = "Première";
        else if (normalized.contains("SECONDE")) target = "Seconde";
        if (target == null) return null;
        String className = target;
        return schoolClasses.findAll().stream()
                .filter(schoolClass -> normalize(schoolClass.getNom()).equals(normalize(className)))
                .findFirst().orElse(null);
    }

    private String currentSchoolYear() {
        LocalDate today = LocalDate.now();
        int startYear = today.getMonthValue() < 9 ? today.getYear() - 1 : today.getYear();
        return startYear + "-" + (startYear + 1);
    }

    private String stableProgramId(String classId) {
        return "official-" + classId;
    }

    private String normalize(String value) {
        return java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFKD)
                .replaceAll("\\p{M}", "").toUpperCase(Locale.ROOT);
    }

    private String stripHtml(String value) {
        return value.replaceAll("<[^>]+>", " ").replace("&nbsp;", " ").replaceAll("\\s+", " ").trim();
    }

    private String decodeHtml(String value) {
        return value.replace("&amp;", "&").replace("&#038;", "&").replace("&quot;", "\"")
                .replace("&#039;", "'").replace("&nbsp;", " ");
    }

    private String normalizeFileName(String fileName, String fallback) {
        if (fileName == null || fileName.isBlank()) return fallback;
        String name = fileName.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (name.isBlank()) return fallback;
        if (!name.toLowerCase(Locale.ROOT).endsWith(".pdf")) name += ".pdf";
        return name.substring(0, Math.min(180, name.length()));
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

    public record SyncResult(List<OfficialProgramResponse> programs, int publishedCount, int coursesCreated) {
    }

    public record PublishedProgram(OfficialProgramResponse program) {
    }

    public record DownloadedProgram(String name, byte[] bytes) {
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
        static OfficialProgramChunkResponse from(OfficialProgramChunk chunk) {
            return new OfficialProgramChunkResponse(chunk.getId(), chunk.getProgramId(), chunk.getClassId(),
                    chunk.getClassName(), chunk.getLevel(), chunk.getSubject(), chunk.getContent());
        }
    }

    private record StudentAccess(UUID userId, String classId) {
    }

    private record ScoredChunk(OfficialProgramChunk chunk, int score) {
    }
}