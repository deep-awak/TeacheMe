package com.teachme.education.service;

import com.teachme.education.domain.LearningProgress;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.LearningProgressRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DashboardService {
    private final JdbcTemplate jdbc;
    private final StudentProfileRepository profiles;
    private final LearningProgressRepository progress;
    private final AuthAuthorizationClient authorization;

    @Transactional(readOnly = true)
    public StudentDashboard student(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || "SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ce tableau de bord est réservé aux élèves actifs.");
        }
        StudentProfile profile = profiles.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Profil de classe requis."));
        String classId = profile.getClassId();
        int courses = count("SELECT count(*) FROM courses WHERE class_id = ?", classId);
        int assignments = count("SELECT count(*) FROM assignments WHERE class_id = ?", classId);
        int submitted = count("SELECT count(*) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id WHERE s.student_id = ? AND a.class_id = ?", userId, classId);
        int graded = count("SELECT count(*) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id WHERE s.student_id = ? AND a.class_id = ? AND s.score IS NOT NULL", userId, classId);
        Double assignmentAverage = decimal("""
                SELECT avg(s.score * 100.0 / a.max_score)
                FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id
                WHERE s.student_id = ? AND a.class_id = ? AND s.score IS NOT NULL
                """, userId, classId);
        int assessmentAttempts = count("SELECT count(*) FROM assessment_attempts t JOIN assessments a ON a.id = t.assessment_id WHERE t.user_id = ? AND a.class_id = ?", userId, classId);
        Double assessmentAverage = decimal("""
                SELECT avg(t.score * 100.0 / jsonb_array_length(a.questions))
                FROM assessment_attempts t JOIN assessments a ON a.id = t.assessment_id
                WHERE t.user_id = ? AND a.class_id = ?
                """, userId, classId);
        List<LearningProgress> programs = progress.findAllByUserId(userId);
        int completed = programs.stream().flatMap(item -> item.getChapters().stream())
                .mapToInt(chapter -> "TERMINE".equals(chapter.status()) ? 1 : 0).sum();
        int total = programs.stream().mapToInt(item -> item.getChapters().size()).sum();
        return new StudentDashboard(courses, assignments, submitted, graded, assignmentAverage,
                assessmentAttempts, assessmentAverage, programs.size(), completed, total,
                total == 0 ? 0 : Math.round(completed * 100.0f / total));
    }

    @Transactional(readOnly = true)
    public AdminDashboard administrator(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le tableau de bord global est réservé au superadmin.");
        }
        return new AdminDashboard(profiles.count(), count("SELECT count(*) FROM courses"),
                count("SELECT count(*) FROM assignments"), count("SELECT count(*) FROM assignment_submissions"),
                count("SELECT count(*) FROM assignment_submissions WHERE score IS NOT NULL"),
                decimal("SELECT avg(s.score * 100.0 / a.max_score) FROM assignment_submissions s JOIN assignments a ON a.id = s.assignment_id WHERE s.score IS NOT NULL"),
                count("SELECT count(*) FROM assessment_attempts"),
                decimal("SELECT avg(t.score * 100.0 / jsonb_array_length(a.questions)) FROM assessment_attempts t JOIN assessments a ON a.id = t.assessment_id"),
                count("SELECT count(*) FROM library_resources"), count("SELECT count(*) FROM audit_events"));
    }

    private UUID userId(Jwt identity) {
        try {
            return UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
    }

    private int count(String sql, Object... args) {
        Integer value = jdbc.queryForObject(sql, Integer.class, args);
        return value == null ? 0 : value;
    }

    private Double decimal(String sql, Object... args) {
        return jdbc.queryForObject(sql, Double.class, args);
    }

    public record StudentDashboard(int coursesCount, int assignmentsCount, int submittedAssignmentsCount,
                                   int gradedAssignmentsCount, Double assignmentAveragePercent,
                                   int assessmentAttemptsCount, Double assessmentAveragePercent,
                                   int programsStarted, int chaptersCompleted, int chaptersTotal,
                                   int progressionPercent) { }

    public record AdminDashboard(long studentsCount, int coursesCount, int assignmentsCount,
                                 int submissionsCount, int gradedSubmissionsCount,
                                 Double assignmentAveragePercent, int assessmentAttemptsCount,
                                 Double assessmentAveragePercent, int resourcesCount, int auditEventsCount) { }
}