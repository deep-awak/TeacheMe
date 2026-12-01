package com.teachme.education.service;

import com.teachme.education.domain.Assignment;
import com.teachme.education.domain.AssignmentSubmission;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.AdminAssignmentResponse;
import com.teachme.education.dto.CreateAssignmentRequest;
import com.teachme.education.dto.StudentAssignmentResponse;
import com.teachme.education.repository.AssignmentRepository;
import com.teachme.education.repository.AssignmentSubmissionRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import com.teachme.education.storage.EducationFileStorage;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AssignmentService {
    public static final long MAX_SUBMISSION_BYTES = 20L * 1024 * 1024;

    private final AssignmentRepository assignments;
    private final AssignmentSubmissionRepository submissions;
    private final SchoolClassRepository schoolClasses;
    private final StudentProfileRepository profiles;
    private final AuthAuthorizationClient authorization;
    private final EducationFileStorage fileStorage;
    private final AuditService audit;
    private final Clock clock;

    @Transactional
    public CreatedAssignment create(Jwt identity, CreateAssignmentRequest request) {
        UUID userId = requireSuperadmin(identity);
        SchoolClass schoolClass = schoolClasses.findById(request.classeId().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable pour ce devoir."));
        if (!request.dueAt().isAfter(clock.instant())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La date limite doit être dans le futur.");
        }
        Assignment assignment = assignments.save(Assignment.create(
                UUID.randomUUID(), schoolClass.getId(), request.titre().trim(), request.matiere().trim(),
                request.consigne().trim(), request.dueAt(), request.maxScore(), userId, clock.instant()
        ));
        audit.record(userId, "ASSIGNMENT_CREATED", "assignment", assignment.getId().toString(), schoolClass.getId());
        return new CreatedAssignment(assignment.getId().toString());
    }

    @Transactional(readOnly = true)
    public List<StudentAssignmentResponse> listForCurrentClass(Jwt identity) {
        Actor actor = requireStudent(identity);
        SchoolClass schoolClass = schoolClasses.findById(actor.classId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Classe introuvable pour ce compte."));
        List<Assignment> classAssignments = assignments.findAllByClassIdOrderByDueAtAsc(actor.classId());
        if (classAssignments.isEmpty()) return List.of();
        List<UUID> assignmentIds = classAssignments.stream().map(Assignment::getId).toList();
        Map<UUID, AssignmentSubmission> mySubmissions = submissions
                .findAllByAssignmentIdInAndStudentId(assignmentIds, actor.userId()).stream()
                .collect(Collectors.toMap(AssignmentSubmission::getAssignmentId, Function.identity()));
        return classAssignments.stream()
                .map(assignment -> toStudentResponse(assignment, schoolClass, mySubmissions.get(assignment.getId())))
                .toList();
    }

    @Transactional
    public StudentAssignmentResponse submit(Jwt identity, UUID assignmentId, String originalName, byte[] bytes) {
        Actor actor = requireStudent(identity);
        Assignment assignment = assignments.findForUpdate(assignmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Devoir introuvable."));
        if (!assignment.getClassId().equals(actor.classId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Devoir introuvable dans cette classe.");
        }
        Instant now = clock.instant();
        if (now.isAfter(assignment.getDueAt())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La date limite de remise est dépassée.");
        }
        DetectedSubmission detected = detectSubmission(originalName, bytes);
        AssignmentSubmission existing = submissions.findForUpdateByAssignmentAndStudent(assignmentId, actor.userId()).orElse(null);
        UUID submissionId = existing == null ? UUID.randomUUID() : existing.getId();
        String fileName = normalizeFileName(originalName);
        String storageKey = fileStorage.store("assignment-submissions/" + assignmentId, submissionId,
                detected.extension(), bytes);
        String previousStorageKey = existing == null ? null : existing.getStorageKey();
        AssignmentSubmission saved;
        try {
            AssignmentSubmission submission = existing == null
                    ? AssignmentSubmission.create(submissionId, assignmentId, actor.userId(), fileName,
                    detected.mimeType(), bytes.length, storageKey, now)
                    : existing;
            if (existing != null) submission.replaceFile(fileName, detected.mimeType(), bytes.length, storageKey, now);
            saved = submissions.save(submission);
        } catch (RuntimeException exception) {
            fileStorage.delete(storageKey);
            throw exception;
        }
        if (previousStorageKey != null) {
            if (TransactionSynchronizationManager.isSynchronizationActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        fileStorage.delete(previousStorageKey);
                    }
                });
            } else {
                fileStorage.delete(previousStorageKey);
            }
        }
        SchoolClass schoolClass = schoolClasses.findById(actor.classId()).orElseThrow();
        audit.record(actor.userId(), "ASSIGNMENT_SUBMITTED", "assignment_submission", saved.getId().toString(), assignmentId.toString());
        return toStudentResponse(assignment, schoolClass, saved);
    }

    @Transactional(readOnly = true)
    public List<AdminAssignmentResponse> listForAdministration(Jwt identity) {
        requireSuperadmin(identity);
        List<Assignment> allAssignments = assignments.findAllByOrderByCreatedAtDesc();
        if (allAssignments.isEmpty()) return List.of();
        List<UUID> assignmentIds = allAssignments.stream().map(Assignment::getId).toList();
        Map<String, SchoolClass> classes = schoolClasses.findAll().stream()
                .collect(Collectors.toMap(SchoolClass::getId, Function.identity()));
        Map<UUID, List<AssignmentSubmission>> byAssignment = submissions
                .findAllByAssignmentIdInOrderBySubmittedAtDesc(assignmentIds).stream()
                .collect(Collectors.groupingBy(AssignmentSubmission::getAssignmentId));
        List<UUID> studentIds = byAssignment.values().stream().flatMap(Collection::stream)
                .map(AssignmentSubmission::getStudentId).distinct().toList();
        Map<UUID, StudentProfile> studentProfiles = studentIds.isEmpty() ? Map.of() : profiles.findAllByUserIdIn(studentIds).stream()
                .collect(Collectors.toMap(StudentProfile::getUserId, Function.identity()));
        return allAssignments.stream().map(assignment -> {
            SchoolClass schoolClass = classes.get(assignment.getClassId());
            List<AdminAssignmentResponse.Submission> assignmentSubmissions = byAssignment
                    .getOrDefault(assignment.getId(), List.of()).stream()
                    .map(submission -> toAdminSubmission(submission, studentProfiles.get(submission.getStudentId())))
                    .toList();
            return new AdminAssignmentResponse(assignment.getId().toString(), assignment.getClassId(),
                    schoolClass == null ? assignment.getClassId() : schoolClass.getNom(), assignment.getTitle(),
                    assignment.getSubject(), assignment.getInstructions(), assignment.getDueAt(), assignment.getMaxScore(),
                    assignmentSubmissions);
        }).toList();
    }

    @Transactional
    public AdminAssignmentResponse.Submission grade(Jwt identity, UUID submissionId, int score, String feedback) {
        UUID adminId = requireSuperadmin(identity);
        AssignmentSubmission submission = submissions.findForUpdate(submissionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Remise introuvable."));
        Assignment assignment = assignments.findById(submission.getAssignmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Devoir introuvable."));
        if (score < 0 || score > assignment.getMaxScore()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La note doit être comprise entre 0 et le barème du devoir.");
        }
        String normalizedFeedback = feedback == null ? "" : feedback.trim();
        if (normalizedFeedback.length() > 1200) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’appréciation ne peut pas dépasser 1 200 caractères.");
        }
        submission.grade(score, normalizedFeedback, adminId, clock.instant());
        submissions.save(submission);
        audit.record(adminId, "ASSIGNMENT_GRADED", "assignment_submission", submissionId.toString(), "");
        return toAdminSubmission(submission, profiles.findById(submission.getStudentId()).orElse(null));
    }

    @Transactional(readOnly = true)
    public DownloadedSubmission downloadOwnSubmission(Jwt identity, UUID assignmentId) {
        Actor actor = requireStudent(identity);
        Assignment assignment = assignments.findById(assignmentId)
                .filter(item -> item.getClassId().equals(actor.classId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Remise introuvable."));
        AssignmentSubmission submission = submissions.findByAssignmentIdAndStudentId(assignment.getId(), actor.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Remise introuvable."));
        return downloaded(submission);
    }

    @Transactional(readOnly = true)
    public DownloadedSubmission downloadForAdministration(Jwt identity, UUID submissionId) {
        requireSuperadmin(identity);
        AssignmentSubmission submission = submissions.findById(submissionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Remise introuvable."));
        return downloaded(submission);
    }

    private DownloadedSubmission downloaded(AssignmentSubmission submission) {
        return new DownloadedSubmission(submission.getFileName(), submission.getMimeType(),
                fileStorage.read(submission.getStorageKey()));
    }

    private StudentAssignmentResponse toStudentResponse(
            Assignment assignment,
            SchoolClass schoolClass,
            AssignmentSubmission submission
    ) {
        StudentAssignmentResponse.Submission mySubmission = submission == null ? null
                : new StudentAssignmentResponse.Submission(submission.getId().toString(), submission.getFileName(),
                submission.getSubmittedAt(), submission.getScore(), submission.getFeedback(), submission.getGradedAt(),
                "/api/assignments/" + assignment.getId() + "/submissions/file");
        return new StudentAssignmentResponse(assignment.getId().toString(), assignment.getClassId(), schoolClass.getNom(),
                assignment.getTitle(), assignment.getSubject(), assignment.getInstructions(), assignment.getDueAt(),
                assignment.getMaxScore(), mySubmission);
    }

    private AdminAssignmentResponse.Submission toAdminSubmission(AssignmentSubmission submission, StudentProfile profile) {
        return new AdminAssignmentResponse.Submission(submission.getId().toString(),
                profile == null ? "Élève" : profile.getFullName(), submission.getFileName(), submission.getSubmittedAt(),
                submission.getScore(), submission.getFeedback(), submission.getGradedAt(),
                "/api/admin/assignments/submissions/" + submission.getId() + "/file");
    }

    private Actor requireStudent(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour accéder aux devoirs.");
        }
        StudentProfile profile = profiles.findById(userId).orElse(null);
        if ("SUPERADMIN".equals(access.role()) || profile == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les devoirs sont réservés aux élèves rattachés à une classe.");
        }
        return new Actor(userId, profile.getClassId());
    }

    private UUID requireSuperadmin(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette action est réservée au superadmin de l’ONG.");
        }
        return userId;
    }

    private UUID userId(Jwt identity) {
        try {
            return UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
    }

    private DetectedSubmission detectSubmission(String originalName, byte[] bytes) {
        if (bytes == null || bytes.length == 0 || bytes.length > MAX_SUBMISSION_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier doit contenir au moins un octet et ne pas dépasser 20 Mo.");
        }
        String extension = extension(originalName);
        EducationFileStorage.DetectedMedia detectedMedia = EducationFileStorage.detectMedia(bytes);
        if (".pdf".equals(extension) && detectedMedia != null && "application/pdf".equals(detectedMedia.mimeType())) {
            return new DetectedSubmission("application/pdf", ".pdf");
        }
        if ((".png".equals(extension) || ".jpg".equals(extension) || ".jpeg".equals(extension) || ".webp".equals(extension))
                && detectedMedia != null && "images".equals(detectedMedia.folder())
                && extensionMatches(extension, detectedMedia.extension())) {
            return new DetectedSubmission(detectedMedia.mimeType(), detectedMedia.extension());
        }
        if (".txt".equals(extension) && isUtf8Text(bytes)) {
            return new DetectedSubmission("text/plain; charset=UTF-8", ".txt");
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formats acceptés : PDF, PNG, JPEG, WebP ou fichier texte UTF-8.");
    }

    private boolean extensionMatches(String extension, String detectedExtension) {
        return extension.equals(detectedExtension) || (".jpeg".equals(extension) && ".jpg".equals(detectedExtension));
    }

    private boolean isUtf8Text(byte[] bytes) {
        try {
            String text = StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes)).toString();
            return text.indexOf('\0') < 0;
        } catch (java.nio.charset.CharacterCodingException exception) {
            return false;
        }
    }

    private String extension(String originalName) {
        String normalized = originalName == null ? "" : originalName.replace('\\', '/');
        int separator = normalized.lastIndexOf('/');
        String name = normalized.substring(separator + 1);
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot).toLowerCase(java.util.Locale.ROOT);
    }

    private String normalizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) return "devoir";
        String normalized = fileName.replace('\\', '/');
        normalized = normalized.substring(normalized.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        return normalized.isBlank() ? "devoir" : normalized.substring(0, Math.min(180, normalized.length()));
    }

    public record CreatedAssignment(String id) { }

    public record DownloadedSubmission(String fileName, String mimeType, byte[] content) { }

    private record Actor(UUID userId, String classId) { }

    private record DetectedSubmission(String mimeType, String extension) { }
}