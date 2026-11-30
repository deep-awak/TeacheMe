package com.teachme.sessions.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.teachme.sessions.domain.SessionFeedback;
import com.teachme.sessions.domain.SessionStatus;
import com.teachme.sessions.domain.StudySession;
import com.teachme.sessions.dto.CreateSessionRequest;
import com.teachme.sessions.dto.SessionFeedbackRequest;
import com.teachme.sessions.dto.SessionFeedbackResponse;
import com.teachme.sessions.dto.SessionPageResponse;
import com.teachme.sessions.dto.SessionResponse;
import com.teachme.sessions.repository.SessionFeedbackRepository;
import com.teachme.sessions.repository.StudySessionRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StudySessionService {
    private static final ObjectMapper CURSOR_MAPPER = new ObjectMapper();
    private static final Duration REGISTRATION_CUTOFF = Duration.ofMinutes(5);
    private static final Set<SessionStatus> CLOSED_STATUSES = Set.of(SessionStatus.TERMINEE, SessionStatus.ANNULEE);
    private static final List<SessionStatus> SCHEDULABLE_STATUSES = List.of(
            SessionStatus.OUVERTE, SessionStatus.TIRAGE_EFFECTUE, SessionStatus.EN_COURS
    );

    private final StudySessionRepository sessions;
    private final SessionFeedbackRepository feedbacks;
    private final SessionIdentityClient identities;
    private final SessionEducationClient education;
    private final SessionAuditClient audit;
    private final GoogleCalendarService calendar;
    private final EntityManager entityManager;
    private final JdbcTemplate jdbc;
    private final Clock clock;
    @Value("${teachme.demo.enabled:false}")
    private boolean demoEnabled;

    @Transactional
    public SessionPageResponse listSessions(Jwt identity, String statusFilter, String cursor, int requestedLimit) {
        processDueSessions();
        Actor actor = requireActor(identity);
        int limit = Math.max(1, Math.min(requestedLimit, 100));
        Cursor decoded = decodeCursor(cursor);
        List<StudySession> visible = sessions.findAll().stream()
                .filter(session -> canView(actor, session))
                .filter(session -> matchesStatus(session.getStatus(), statusFilter))
                .sorted(Comparator.comparing(StudySession::getCreatedAt).reversed()
                        .thenComparing(StudySession::getId, Comparator.reverseOrder()))
                .toList();
        List<StudySession> afterCursor = decoded == null ? visible : visible.stream()
                .filter(session -> session.getCreatedAt().isBefore(decoded.createdAt())
                        || (session.getCreatedAt().equals(decoded.createdAt()) && session.getId().compareTo(decoded.id()) < 0))
                .toList();
        List<StudySession> page = afterCursor.stream().limit(limit + 1L).toList();
        boolean hasNext = page.size() > limit;
        List<StudySession> resultPage = hasNext ? page.subList(0, limit) : page;
        List<SessionResponse> result = toResponses(resultPage, actor);
        String nextCursor = hasNext && !resultPage.isEmpty() ? encodeCursor(resultPage.getLast()) : null;
        return new SessionPageResponse(result, nextCursor, hasNext, visible.size());
    }

    @Transactional
    public Map<String, Object> markAttendance(Jwt identity, String sessionId, List<UUID> presentUserIds) {
        processDueSessions();
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        requireOrganizer(actor, session, "Seul l’animateur peut enregistrer les présences.");
        if (session.getStatus() != SessionStatus.TERMINEE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Les présences sont enregistrées après la fin de la session.");
        }
        if (session.getSelectedUserIds().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Aucun participant n’a été sélectionné pour cette session.");
        }
        Set<UUID> present = Set.copyOf(presentUserIds == null ? List.of() : presentUserIds);
        if (!session.getSelectedUserIds().containsAll(present)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La liste contient un utilisateur non sélectionné pour cette session.");
        }
        Instant markedAt = clock.instant();
        for (UUID selectedUserId : session.getSelectedUserIds()) {
            jdbc.update("""
                    INSERT INTO session_attendance(session_id, user_id, present, marked_by, marked_at)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT (session_id, user_id) DO UPDATE
                    SET present = EXCLUDED.present, marked_by = EXCLUDED.marked_by, marked_at = EXCLUDED.marked_at
                    """, sessionId, selectedUserId, present.contains(selectedUserId), actor.userId(), markedAt);
        }
        audit.record(actor.userId(), "SESSION_ATTENDANCE_RECORDED", "study_session", sessionId,
                "participants=" + session.getSelectedUserIds().size());
        return attendanceForSession(sessionId);
    }

    @Transactional(readOnly = true)
    public AttendanceReport attendanceForOrganizer(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        validateSessionId(sessionId);
        StudySession session = sessions.findById(sessionId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session introuvable."));
        requireOrganizer(actor, session, "Seul l’animateur peut consulter les présences de cette session.");
        if (session.getStatus() != SessionStatus.TERMINEE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Les présences sont disponibles après la fin de la session.");
        }
        List<AttendanceEntry> entries = jdbc.query("""
                SELECT user_id, present FROM session_attendance WHERE session_id = ?
                """, (rs, row) -> new AttendanceEntry(rs.getObject("user_id", UUID.class), rs.getBoolean("present")), sessionId);
        Map<UUID, Boolean> presenceByUser = entries.stream()
                .collect(java.util.stream.Collectors.toMap(AttendanceEntry::userId, AttendanceEntry::present));
        Map<UUID, SessionIdentityClient.UserSummary> people = users(session.getSelectedUserIds()).values().stream()
                .collect(java.util.stream.Collectors.toMap(SessionIdentityClient.UserSummary::userId, user -> user));
        List<AttendanceParticipant> participants = session.getSelectedUserIds().stream()
                .map(userId -> {
                    SessionIdentityClient.UserSummary person = people.get(userId);
                    return new AttendanceParticipant(userId,
                            person == null ? "Étudiant" : person.nomComplet(), presenceByUser.get(userId));
                }).toList();
        return new AttendanceReport(sessionId, !entries.isEmpty(), participants);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> attendanceForCurrentUser(Jwt identity) {
        Actor actor = requireActor(identity);
        Map<String, Object> summary = jdbc.queryForMap("""
                SELECT count(*) AS sessions_recorded,
                       count(*) FILTER (WHERE present) AS sessions_attended
                FROM session_attendance WHERE user_id = ?
                """, actor.userId());
        long recorded = ((Number) summary.get("sessions_recorded")).longValue();
        long attended = ((Number) summary.get("sessions_attended")).longValue();
        return Map.of("sessionsRecorded", recorded, "sessionsAttended", attended,
                "attendancePercent", recorded == 0 ? 0 : Math.round(attended * 100.0 / recorded));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> attendanceSummaryForAdministrator(Jwt identity) {
        Actor actor = requireActor(identity);
        requireSuperadmin(actor);
        Map<String, Object> summary = jdbc.queryForMap("""
                SELECT count(*) AS recorded_attendance,
                       count(*) FILTER (WHERE present) AS present_count,
                       count(DISTINCT session_id) AS sessions_with_attendance
                FROM session_attendance
                """);
        long recorded = ((Number) summary.get("recorded_attendance")).longValue();
        long present = ((Number) summary.get("present_count")).longValue();
        return Map.of("recordedAttendance", recorded, "presentCount", present,
                "sessionsWithAttendance", ((Number) summary.get("sessions_with_attendance")).longValue(),
                "attendancePercent", recorded == 0 ? 0 : Math.round(present * 100.0 / recorded));
    }

    private Map<String, Object> attendanceForSession(String sessionId) {
        Map<String, Object> summary = jdbc.queryForMap("""
                SELECT count(*) AS recorded, count(*) FILTER (WHERE present) AS present_count
                FROM session_attendance WHERE session_id = ?
                """, sessionId);
        return Map.of("sessionId", sessionId,
                "recorded", ((Number) summary.get("recorded")).longValue(),
                "present", ((Number) summary.get("present_count")).longValue());
    }

    public record AttendanceReport(String sessionId, boolean recorded, List<AttendanceParticipant> participants) { }
    public record AttendanceParticipant(UUID userId, String name, Boolean present) { }
    private record AttendanceEntry(UUID userId, boolean present) { }

    @Transactional(readOnly = true)
    public Map<String, Object> demoSessions(Jwt identity) {
        Actor actor = requireActor(identity);
        requireSuperadmin(actor);
        if (!demoEnabled) return Map.of("enabled", false, "sessions", List.of());
        List<StudySession> allSessions = sessions.findAll().stream()
                .sorted(Comparator.comparing(StudySession::getCreatedAt).reversed()
                        .thenComparing(StudySession::getId, Comparator.reverseOrder()))
                .toList();
        return Map.of("enabled", true, "sessions", toResponses(allSessions, actor));
    }

    @Transactional
    public SessionResponse launchDemoSession(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        requireSuperadmin(actor);
        if (!demoEnabled) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les commandes de démonstration sont désactivées.");
        }
        StudySession session = getForUpdate(sessionId);
        if (CLOSED_STATUSES.contains(session.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cette session ne peut pas être lancée en mode démonstration.");
        }
        List<UUID> pool = new ArrayList<>(new LinkedHashSet<>(session.getRegisteredUserIds()));
        if (pool.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aucun élève inscrit : faites inscrire des élèves avant le tirage.");
        }
        Collections.shuffle(pool);
        session.launchDemo(pool, clock.instant());
        return toResponse(session, actor);
    }

    @Transactional
    public SessionResponse createSession(Jwt identity, CreateSessionRequest request) {
        Actor actor = requireActor(identity);
        if ("SUPERADMIN".equals(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les administrateurs ne peuvent pas créer de créneaux.");
        }
        List<String> classIds = targetClassIds(request);
        List<SessionEducationClient.SchoolClass> allClasses = education.classes();
        Map<String, SessionEducationClient.SchoolClass> classesById = new HashMap<>();
        allClasses.forEach(schoolClass -> classesById.put(schoolClass.id(), schoolClass));
        if (classIds.stream().anyMatch(classId -> !classesById.containsKey(classId))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Une des classes ciblées est introuvable.");
        }
        Instant startsAt = request.dateHeure().toInstant();
        Instant endsAt = request.dateFin().toInstant();
        validateSchedule(startsAt, endsAt);
        for (String classId : classIds.stream().sorted().toList()) lockClass(classId);
        if (sessions.countOverlaps(classIds, CLOSED_STATUSES, startsAt, endsAt) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce créneau chevauche déjà une session de la même classe.");
        }
        if (!calendar.isConnected(actor.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Connectez Google Calendar avant de planifier une session.");
        }

        Instant now = clock.instant();
        String id = "ses-" + UUID.randomUUID().toString().replace("-", "");
        int capacity = request.nbPlaces() == null ? 5 : request.nbPlaces();
        StudySession session = StudySession.create(id, actor.userId(), classIds, request.matiere().trim(),
                request.theme().trim(), startsAt, endsAt, capacity, now);
        GoogleCalendarService.MeetResult meeting = calendar.createMeeting(actor.userId(), id,
                "TeachMe · " + request.matiere().trim() + " · " + request.theme().trim(),
                "Session d’apprentissage TeachMe", startsAt, endsAt);
        session.attachCalendarEvent(meeting.eventId(), meeting.meetUrl());
        sessions.save(session);
        audit.record(actor.userId(), "SESSION_CREATED", "study_session", id, "");
        return toResponse(session, actor);
    }

    @Transactional
    public SessionResponse register(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        advance(session, clock.instant());
        if (session.getOrganizerId().equals(actor.userId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vous êtes déjà l’animateur de cette session.");
        }
        if (actor.classId() == null || !session.getTargetClassIds().contains(actor.classId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette session est réservée aux classes ciblées par son animateur.");
        }
        if (session.getStatus() != SessionStatus.OUVERTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Les inscriptions sont closes 5 minutes avant le début.");
        }
        if (session.getRegisteredUserIds().size() >= session.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette session a atteint son nombre maximal de places.");
        }
        session.addRegistration(actor.userId());
        audit.record(actor.userId(), "SESSION_REGISTERED", "study_session", sessionId, "");
        return toResponse(session, actor);
    }

    @Transactional
    public SessionResponse invite(Jwt identity, String sessionId, List<UUID> requestedUserIds, boolean inviteAllClass) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        if ("SUPERADMIN".equals(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les administrateurs ne peuvent pas inviter des participants à une session.");
        }
        requireOrganizer(actor, session, "Seul l’animateur peut inviter des participants.");
        List<UUID> candidateIds = inviteAllClass
                ? education.classProfiles(session.getTargetClassIds().getFirst()).stream().map(SessionEducationClient.StudentProfile::userId).toList()
                : requestedUserIds == null ? List.of() : requestedUserIds;
        if (inviteAllClass && session.getTargetClassIds().size() > 1) {
            LinkedHashSet<UUID> merged = new LinkedHashSet<>(candidateIds);
            session.getTargetClassIds().stream().skip(1).flatMap(classId -> education.classProfiles(classId).stream())
                    .map(SessionEducationClient.StudentProfile::userId).forEach(merged::add);
            candidateIds = List.copyOf(merged);
        }
        Map<UUID, SessionIdentityClient.UserSummary> users = users(candidateIds);
        for (UUID userId : candidateIds) {
            SessionEducationClient.StudentProfile profile = education.profile(userId);
            SessionIdentityClient.UserSummary user = users.get(userId);
            if (user == null || !"VALIDE".equals(user.status()) || profile == null
                    || !session.getTargetClassIds().contains(profile.classId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Une personne invitée doit appartenir à une classe ciblée.");
            }
            session.invite(userId);
        }
        audit.record(actor.userId(), "SESSION_PARTICIPANTS_INVITED", "study_session", sessionId,
                "recipients=" + candidateIds.size());
        return toResponse(session, actor);
    }

    @Transactional
    public SessionResponse respondToInvitation(Jwt identity, String sessionId, String response) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        if (!session.getInvitedUserIds().contains(actor.userId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous n’avez pas été invité à cette session.");
        }
        if (!"ACCEPTEE".equals(response) && !"REFUSEE".equals(response)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Réponse d’invitation invalide.");
        }
        session.respondToInvitation(actor.userId(), "ACCEPTEE".equals(response));
        audit.record(actor.userId(), "SESSION_INVITATION_RESPONDED", "study_session", sessionId, response);
        return toResponse(session, actor);
    }

    @Transactional
    public SessionResponse update(Jwt identity, String sessionId, CreateSessionRequest request) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        requireOrganizer(actor, session, "Seul l’animateur ou le superadmin peut modifier cette session.");
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Une fois ouvert, un créneau ne peut plus être modifié. Il peut uniquement être annulé.");
    }

    @Transactional
    public void delete(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        requireOrganizer(actor, session, "Seul l’animateur ou le superadmin peut supprimer cette session.");
        advance(session, clock.instant());
        if (session.getStatus() != SessionStatus.OUVERTE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Une session commencée ou terminée ne peut pas être supprimée.");
        }
        if (session.getCalendarEventId() != null) calendar.cancelMeeting(session.getOrganizerId(), session.getCalendarEventId());
        sessions.delete(session);
        audit.record(actor.userId(), "SESSION_DELETED", "study_session", sessionId, "");
    }

    @Transactional
    public SessionResponse cancel(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        requireOrganizer(actor, session, "Seul l’animateur peut changer le statut de cette session.");
        advance(session, clock.instant());
        if (session.getStatus() == SessionStatus.TERMINEE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cette session est déjà terminée.");
        }
        if (session.getCalendarEventId() != null) calendar.cancelMeeting(session.getOrganizerId(), session.getCalendarEventId());
        session.cancel();
        audit.record(actor.userId(), "SESSION_CANCELLED", "study_session", sessionId, "");
        return toResponse(session, actor);
    }

    @Transactional(readOnly = true)
    public List<SessionFeedbackResponse> listFeedback(Jwt identity, String sessionId) {
        requireActor(identity);
        validateSessionId(sessionId);
        return feedbacks.findAllBySessionIdOrderByCreatedAtDesc(sessionId).stream().map(SessionFeedbackResponse::from).toList();
    }

    @Transactional
    public SessionFeedbackResponse submitFeedback(Jwt identity, String sessionId, SessionFeedbackRequest request) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        if (session.getStatus() != SessionStatus.TERMINEE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Les avis ne peuvent être déposés qu’après la fin de la session.");
        }
        if (session.getOrganizerId().equals(actor.userId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’animateur ne peut pas s’auto-évaluer.");
        }
        if (feedbacks.existsBySessionIdAndAuthorId(sessionId, actor.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vous avez déjà laissé un avis pour cette session.");
        }
        SessionIdentityClient.UserSummary user = users(List.of(actor.userId())).get(actor.userId());
        SessionFeedback feedback = SessionFeedback.create("fb-" + UUID.randomUUID(), sessionId,
                actor.userId(), user == null ? "Étudiant" : user.nomComplet(), session.getOrganizerId(),
                request.note(), request.commentaire().trim(), clock.instant());
        return SessionFeedbackResponse.from(feedbacks.save(feedback));
    }

    @Transactional
    public SessionResponse syncMeeting(Jwt identity, String sessionId) {
        Actor actor = requireActor(identity);
        StudySession session = getForUpdate(sessionId);
        requireOrganizer(actor, session, "Seul l’animateur peut synchroniser le lien Meet.");
        GoogleCalendarService.MeetResult meeting = calendar.createMeeting(session.getOrganizerId(), session.getId(),
                "TeachMe · " + session.getSubject() + " · " + session.getTheme(),
                "Session d’apprentissage TeachMe", session.getStartsAt(), session.getEndsAt());
        session.attachCalendarEvent(meeting.eventId(), meeting.meetUrl());
        return toResponse(session, actor);
    }

    public String calendarAuthorizationUrl(Jwt identity) {
        return calendar.startConsent(requireActor(identity).userId());
    }

    public boolean isCalendarConnected(Jwt identity) {
        return calendar.isConnected(requireActor(identity).userId());
    }

    public void disconnectCalendar(Jwt identity) {
        calendar.disconnect(requireActor(identity).userId());
    }

    @Transactional
    @Scheduled(fixedDelayString = "${teachme.sessions.scheduler-delay:15000}")
    public void processDueSessions() {
        Instant now = clock.instant();
        for (StudySession session : sessions.findAllByStatusIn(SCHEDULABLE_STATUSES)) {
            if ((session.getStatus() == SessionStatus.OUVERTE && now.isBefore(session.getStartsAt().minus(REGISTRATION_CUTOFF)))
                    || (session.getStatus() == SessionStatus.TIRAGE_EFFECTUE && now.isBefore(session.getStartsAt()))
                    || (session.getStatus() == SessionStatus.EN_COURS && now.isBefore(session.getEndsAt()))) continue;
            StudySession locked = sessions.findForUpdate(session.getId()).orElse(null);
            if (locked != null) advance(locked, now);
        }
    }

    private void advance(StudySession session, Instant now) {
        if (session.getStatus() == SessionStatus.ANNULEE || session.getStatus() == SessionStatus.TERMINEE) return;
        if (session.getStatus() == SessionStatus.OUVERTE && !now.isBefore(session.getStartsAt().minus(REGISTRATION_CUTOFF))) {
            List<UUID> draw = new ArrayList<>(session.getRegisteredUserIds());
            Collections.shuffle(draw);
            session.selectParticipants(draw);
        }
        if (!now.isBefore(session.getStartsAt())) session.start();
        if (!now.isBefore(session.getEndsAt())) session.complete();
    }

    private SessionResponse toResponse(StudySession session, Actor actor) {
        List<SessionEducationClient.SchoolClass> classes = education.classes();
        Map<String, SessionEducationClient.SchoolClass> classesById = new HashMap<>();
        classes.forEach(schoolClass -> classesById.put(schoolClass.id(), schoolClass));
        Instant now = clock.instant();
        boolean participantsVisible = !now.isBefore(session.getStartsAt().minus(REGISTRATION_CUTOFF))
                && canView(actor, session);
        List<UUID> registrations = participantsVisible ? List.copyOf(session.getRegisteredUserIds()) : List.of();
        LinkedHashSet<UUID> ids = new LinkedHashSet<>();
        ids.add(session.getOrganizerId());
        ids.addAll(registrations);
        Map<UUID, SessionIdentityClient.UserSummary> users = users(List.copyOf(ids));
        List<SessionFeedback> sessionFeedbacks = feedbacks.findAllBySessionIdOrderByCreatedAtDesc(session.getId());
        return toResponse(session, actor, classesById, users, sessionFeedbacks);
    }

    private List<SessionResponse> toResponses(List<StudySession> sessions, Actor actor) {
        if (sessions.isEmpty()) return List.of();
        Map<String, SessionEducationClient.SchoolClass> classesById = new HashMap<>();
        education.classes().forEach(schoolClass -> classesById.put(schoolClass.id(), schoolClass));
        Instant now = clock.instant();
        LinkedHashSet<UUID> userIds = new LinkedHashSet<>();
        sessions.forEach(session -> {
            userIds.add(session.getOrganizerId());
            if (!now.isBefore(session.getStartsAt().minus(REGISTRATION_CUTOFF)) && canView(actor, session)) {
                userIds.addAll(session.getRegisteredUserIds());
            }
        });
        Map<UUID, SessionIdentityClient.UserSummary> users = users(List.copyOf(userIds));
        List<SessionFeedback> allFeedback = feedbacks.findAllBySessionIdInOrderByCreatedAtDesc(
                sessions.stream().map(StudySession::getId).toList());
        Map<String, List<SessionFeedback>> feedbackBySession = new HashMap<>();
        allFeedback.forEach(feedback -> feedbackBySession.computeIfAbsent(feedback.getSessionId(), ignored -> new ArrayList<>()).add(feedback));
        return sessions.stream().map(session -> toResponse(session, actor, classesById, users,
                feedbackBySession.getOrDefault(session.getId(), List.of()))).toList();
    }

    private SessionResponse toResponse(
            StudySession session,
            Actor actor,
            Map<String, SessionEducationClient.SchoolClass> classesById,
            Map<UUID, SessionIdentityClient.UserSummary> users,
            List<SessionFeedback> sessionFeedbacks
    ) {
        Instant now = clock.instant();
        boolean participantsVisible = !now.isBefore(session.getStartsAt().minus(REGISTRATION_CUTOFF))
                && canView(actor, session);
        List<UUID> registrations = participantsVisible ? List.copyOf(session.getRegisteredUserIds()) : List.of();
        List<UUID> selected = participantsVisible ? List.copyOf(session.getSelectedUserIds()) : List.of();
        List<String> classNames = session.getTargetClassIds().stream().map(classesById::get)
                .filter(java.util.Objects::nonNull).map(SessionEducationClient.SchoolClass::nom).toList();
        List<SessionResponse.ParticipantResponse> details = participantsVisible ? registrations.stream().map(userId -> {
            SessionIdentityClient.UserSummary user = users.get(userId);
            return new SessionResponse.ParticipantResponse(userId, user == null ? "Étudiant" : user.nomComplet(),
                    user == null ? "etudiant" : user.identifiant(), selected.contains(userId));
        }).toList() : List.of();
        Double average = sessionFeedbacks.isEmpty() ? null : Math.round(sessionFeedbacks.stream()
                .mapToInt(SessionFeedback::getRating).average().orElse(0) * 10.0) / 10.0;
        SessionIdentityClient.UserSummary organizer = users.get(session.getOrganizerId());
        String invitationStatus = session.getAcceptedInviteIds().contains(actor.userId()) ? "ACCEPTEE"
                : session.getDeclinedInviteIds().contains(actor.userId()) ? "REFUSEE" : null;
        return new SessionResponse(session.getId(), session.getOrganizerId(),
                organizer == null ? "Animateur" : organizer.nomComplet(),
                organizer == null ? "animateur" : organizer.identifiant(),
                session.getPrimaryClassId(), List.copyOf(session.getTargetClassIds()),
                String.join(", ", classNames), classNames, session.getSubject(), session.getTheme(),
                session.getStartsAt(), session.getEndsAt(), (int) Duration.between(session.getStartsAt(), session.getEndsAt()).toMinutes(),
                session.getCapacity(), session.getStatus(), registrations, selected,
                session.getRegisteredUserIds().size(), session.getSelectedUserIds().size(),
                session.getRegisteredUserIds().contains(actor.userId()), session.getSelectedUserIds().contains(actor.userId()),
                participantsVisible, List.copyOf(session.getInvitedUserIds()), List.copyOf(session.getAcceptedInviteIds()),
                List.copyOf(session.getDeclinedInviteIds()), invitationStatus, details, sessionFeedbacks.size(), average,
                session.getCreatedAt(), session.getMeetUrl());
    }

    private Actor requireActor(Jwt identity) {
        UUID userId;
        try {
            userId = UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
        SessionIdentityClient.Authorization authorization = identities.authorization(userId);
        if (!"VALIDE".equals(authorization.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour accéder aux sessions.");
        }
        String classId = "SUPERADMIN".equals(authorization.role()) ? null : education.profile(userId).classId();
        return new Actor(userId, authorization.role(), classId);
    }

    private void requireSuperadmin(Actor actor) {
        if (!"SUPERADMIN".equals(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Les commandes de démonstration sont réservées au superadmin.");
        }
    }

    private Map<UUID, SessionIdentityClient.UserSummary> users(Collection<UUID> userIds) {
        Map<UUID, SessionIdentityClient.UserSummary> result = new HashMap<>();
        List<UUID> ids = List.copyOf(new LinkedHashSet<>(userIds));
        for (int start = 0; start < ids.size(); start += 100) {
            identities.summaries(ids.subList(start, Math.min(start + 100, ids.size())))
                    .forEach(user -> result.put(user.userId(), user));
        }
        return result;
    }

    private boolean canView(Actor actor, StudySession session) {
        return "SUPERADMIN".equals(actor.role()) || session.getOrganizerId().equals(actor.userId())
                || (actor.classId() != null && session.getTargetClassIds().contains(actor.classId()));
    }

    private void requireOrganizer(Actor actor, StudySession session, String message) {
        if (!session.getOrganizerId().equals(actor.userId()) && !"SUPERADMIN".equals(actor.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, message);
        }
    }

    private StudySession getForUpdate(String id) {
        validateSessionId(id);
        return sessions.findForUpdate(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Session introuvable."));
    }

    private void validateSessionId(String id) {
        if (id == null || !id.matches("ses-[a-z0-9]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Identifiant de session invalide.");
        }
    }

    private List<String> targetClassIds(CreateSessionRequest request) {
        LinkedHashSet<String> ids = new LinkedHashSet<>();
        if (request.classeIds() != null) request.classeIds().stream().map(String::trim).forEach(ids::add);
        if (ids.isEmpty() && request.classeId() != null && !request.classeId().isBlank()) ids.add(request.classeId().trim());
        if (ids.isEmpty() || (request.classeIds() != null && !request.classeIds().isEmpty()
                && ids.size() != request.classeIds().size())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Veuillez choisir au moins une classe cible sans doublon.");
        }
        return List.copyOf(ids);
    }

    private void validateSchedule(Instant start, Instant end) {
        Instant now = clock.instant();
        long minutes = Duration.between(start, end).toMinutes();
        if (start.isBefore(now.plus(REGISTRATION_CUTOFF))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La session doit être planifiée au moins 5 minutes à l’avance.");
        }
        if (minutes < 30 || minutes > 180 || minutes % 30 != 0
                || start.getEpochSecond() % 1800 != 0 || end.getEpochSecond() % 1800 != 0
                || start.getNano() != 0 || end.getNano() != 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le créneau doit durer 30 à 180 minutes par demi-heures.");
        }
    }

    private void lockClass(String classId) {
        entityManager.createNativeQuery("INSERT INTO session_class_scheduling_locks (class_id) VALUES (:id) ON CONFLICT DO NOTHING")
                .setParameter("id", classId).executeUpdate();
        entityManager.createNativeQuery("SELECT class_id FROM session_class_scheduling_locks WHERE class_id = :id FOR UPDATE")
                .setParameter("id", classId).getSingleResult();
    }

    private boolean matchesStatus(SessionStatus status, String filter) {
        if (filter == null || filter.isBlank()) return true;
        return switch (filter) {
            case "OUVERTE" -> status == SessionStatus.OUVERTE;
            case "LIVE" -> status == SessionStatus.TIRAGE_EFFECTUE || status == SessionStatus.EN_COURS;
            case "TERMINEE" -> status == SessionStatus.TERMINEE || status == SessionStatus.ANNULEE;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filtre de statut invalide.");
        };
    }

    private Cursor decodeCursor(String cursor) {
        if (cursor == null || cursor.isBlank()) return null;
        try {
            if (cursor.length() > 512 || !cursor.matches("[A-Za-z0-9_-]+")) throw new IllegalArgumentException();
            JsonNode decoded = CURSOR_MAPPER.readTree(Base64.getUrlDecoder().decode(cursor));
            String id = decoded.path("id").asText(null);
            String createdAt = decoded.path("createdAt").asText(null);
            if (id == null || id.isBlank() || createdAt == null) throw new IllegalArgumentException();
            return new Cursor(Instant.parse(createdAt), id);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Curseur de pagination invalide.");
        } catch (java.io.IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Curseur de pagination invalide.");
        }
    }

    private String encodeCursor(StudySession session) {
        try {
            byte[] value = CURSOR_MAPPER.writeValueAsBytes(Map.of("id", session.getId(), "createdAt", session.getCreatedAt().toString()));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
        } catch (java.io.IOException exception) {
            throw new IllegalStateException("Impossible de créer le curseur de pagination.", exception);
        }
    }

    private record Actor(UUID userId, String role, String classId) { }
    private record Cursor(Instant createdAt, String id) { }
}