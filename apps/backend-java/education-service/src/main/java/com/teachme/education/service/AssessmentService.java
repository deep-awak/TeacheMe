package com.teachme.education.service;

import com.teachme.education.domain.Assessment;
import com.teachme.education.domain.AssessmentAttempt;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.CreateAssessmentRequest;
import com.teachme.education.dto.StudentAssessmentResponse;
import com.teachme.education.repository.AssessmentAttemptRepository;
import com.teachme.education.repository.AssessmentRepository;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AssessmentService {
    private final AssessmentRepository assessments;
    private final AssessmentAttemptRepository attempts;
    private final SchoolClassRepository schoolClasses;
    private final StudentProfileRepository profiles;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;
    private final Clock clock;

    @Transactional
    public CreatedAssessment create(Jwt identity, CreateAssessmentRequest request) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé avant cette action.");
        }
        if (!"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Réservé au superadmin de l’ONG.");
        }
        schoolClasses.findById(request.classeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable pour cet examen."));
        String id = "assessment-" + UUID.randomUUID();
        assessments.save(Assessment.create(
                id,
                request.classeId(),
                request.titre().trim(),
                request.matiere().trim(),
                request.consigne().trim(),
                request.startsAt(),
                request.endsAt(),
                request.toQuestions(),
                userId,
                clock.instant()
        ));
        audit.record(userId, "ASSESSMENT_CREATED", "assessment", id, request.classeId());
        return new CreatedAssessment(id);
    }

    @Transactional(readOnly = true)
    public List<StudentAssessmentResponse> listForCurrentClass(Jwt identity) {
        Actor actor = requireStudent(identity);
        SchoolClass schoolClass = schoolClasses.findById(actor.classId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Classe introuvable pour ce compte."));
        Instant now = clock.instant();
        return assessments.findAllByClassIdOrderByStartsAtAsc(actor.classId()).stream()
                .map(assessment -> toResponse(assessment, schoolClass, attempts.findByAssessmentIdAndUserId(assessment.getId(), actor.userId()).orElse(null), now))
                .toList();
    }

    @Transactional
    public StudentAssessmentResponse submit(Jwt identity, String assessmentId, List<Integer> answers) {
        Actor actor = requireStudent(identity);
        Assessment assessment = assessments.findForUpdate(assessmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Examen de cette classe introuvable."));
        if (!assessment.getClassId().equals(actor.classId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Examen de cette classe introuvable.");
        }
        Instant now = clock.instant();
        if (now.isBefore(assessment.getStartsAt()) || now.isAfter(assessment.getEndsAt())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cet examen n’est pas ouvert.");
        }
        if (attempts.existsByAssessmentIdAndUserId(assessmentId, actor.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Une tentative a déjà été enregistrée pour cet examen.");
        }
        if (answers.size() != assessment.getQuestions().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les réponses fournies ne correspondent pas aux questions.");
        }
        int score = 0;
        for (int index = 0; index < answers.size(); index++) {
            Integer answer = answers.get(index);
            Assessment.Question question = assessment.getQuestions().get(index);
            if (answer == null || answer < 0 || answer >= question.options().size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les réponses fournies ne correspondent pas aux questions.");
            }
            if (answer == question.correctIndex()) score++;
        }
        AssessmentAttempt attempt = attempts.save(AssessmentAttempt.create(assessmentId, actor.userId(), answers, score, now));
        audit.record(actor.userId(), "ASSESSMENT_SUBMITTED", "assessment_attempt", assessmentId, "");
        SchoolClass schoolClass = schoolClasses.findById(actor.classId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Classe introuvable pour ce compte."));
        return toResponse(assessment, schoolClass, attempt, now);
    }

    private StudentAssessmentResponse toResponse(Assessment assessment, SchoolClass schoolClass, AssessmentAttempt attempt, Instant now) {
        boolean open = !now.isBefore(assessment.getStartsAt()) && !now.isAfter(assessment.getEndsAt());
        List<StudentAssessmentResponse.Question> visibleQuestions = open && attempt == null
                ? assessment.getQuestions().stream()
                .map(question -> new StudentAssessmentResponse.Question(question.enonce(), question.options()))
                .toList()
                : List.of();
        StudentAssessmentResponse.Attempt result = attempt == null ? null
                : new StudentAssessmentResponse.Attempt(attempt.getSubmittedAt(), attempt.getScore(), assessment.getQuestions().size());
        return new StudentAssessmentResponse(
                assessment.getId(), assessment.getClassId(), schoolClass.getNom(), assessment.getTitle(),
                assessment.getSubject(), assessment.getInstructions(), assessment.getStartsAt(), assessment.getEndsAt(),
                visibleQuestions, result
        );
    }

    private Actor requireStudent(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour accéder aux évaluations.");
        }
        StudentProfile profile = profiles.findById(userId).orElse(null);
        if ("SUPERADMIN".equals(access.role()) || profile == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les évaluations sont réservées aux élèves rattachés à une classe.");
        }
        return new Actor(userId, profile.getClassId());
    }

    private UUID userId(Jwt identity) {
        try {
            return UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
    }

    public record CreatedAssessment(String id) {
    }

    private record Actor(UUID userId, String classId) {
    }
}