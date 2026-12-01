package com.teachme.sessions.service;

import com.teachme.sessions.domain.SessionStatus;
import com.teachme.sessions.domain.StudySession;
import com.teachme.sessions.repository.SessionFeedbackRepository;
import com.teachme.sessions.repository.StudySessionRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudySessionServiceTest {
    private final StudySessionRepository sessions = mock(StudySessionRepository.class);
    private final SessionFeedbackRepository feedbacks = mock(SessionFeedbackRepository.class);
    private final SessionIdentityClient identities = mock(SessionIdentityClient.class);
    private final SessionEducationClient education = mock(SessionEducationClient.class);
    private final SessionAuditClient audit = mock(SessionAuditClient.class);
    private final GoogleCalendarService calendar = mock(GoogleCalendarService.class);
    private final EntityManager entityManager = mock(EntityManager.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final UUID hostId = UUID.randomUUID();
    private final UUID studentId = UUID.randomUUID();
    private final UUID outsiderId = UUID.randomUUID();
    private final Instant now = Instant.parse("2026-01-01T10:00:00Z");
    private final Clock clock = Clock.fixed(now, ZoneOffset.UTC);
    private final StudySessionService service = new StudySessionService(
            sessions, feedbacks, identities, education, audit, calendar, entityManager, jdbc, clock
    );
    private StudySession session;
    private Jwt studentIdentity;
    private Jwt outsiderIdentity;

    @BeforeEach
    void setUp() {
        session = StudySession.create("ses-session1", hostId, List.of("class-6e"), "Mathématiques", "Équations",
                now.plusSeconds(3600), now.plusSeconds(7200), 5, now);
        studentIdentity = identity(studentId);
        outsiderIdentity = identity(outsiderId);
        when(sessions.findForUpdate(session.getId())).thenReturn(Optional.of(session));
        when(identities.authorization(studentId)).thenReturn(new SessionIdentityClient.Authorization(studentId, "ETUDIANT_EXTERNE", "VALIDE"));
        when(identities.authorization(outsiderId)).thenReturn(new SessionIdentityClient.Authorization(outsiderId, "ETUDIANT_EXTERNE", "VALIDE"));
        when(education.profile(studentId)).thenReturn(new SessionEducationClient.StudentProfile(studentId, "class-6e"));
        when(education.profile(outsiderId)).thenReturn(new SessionEducationClient.StudentProfile(outsiderId, "class-3e"));
        when(identities.summaries(anyList())).thenAnswer(invocation -> {
            List<UUID> userIds = invocation.getArgument(0);
            return userIds.stream()
                    .map(userId -> new SessionIdentityClient.UserSummary(userId, "Utilisateur", "user", "ETUDIANT_EXTERNE", "VALIDE"))
                    .toList();
        });
        when(education.classes()).thenReturn(List.of(new SessionEducationClient.SchoolClass("class-6e", "6e", "Collège")));
        when(feedbacks.findAllBySessionIdOrderByCreatedAtDesc(session.getId())).thenReturn(List.of());
    }

    @Test
    void registrationIsRestrictedToTargetClassesAndHidesParticipantIdsBeforeTheCutoff() {
        var result = service.register(studentIdentity, session.getId());

        assertEquals(1, result.inscritsCount());
        assertTrue(result.isInscrit());
        assertFalse(result.participantsVisible());
        assertTrue(result.inscritsIds().isEmpty());
        assertTrue(result.inscritsDetails().isEmpty());
        assertThrows(ResponseStatusException.class, () -> service.register(outsiderIdentity, session.getId()));
    }

    @Test
    void scheduledSessionDrawsAtFiveMinutesAndStartsAtItsStartTime() {
        session = StudySession.create("ses-session2", hostId, List.of("class-6e"), "Mathématiques", "Équations",
                now.plusSeconds(240), now.plusSeconds(3840), 5, now);
        session.addRegistration(studentId);
        when(sessions.findAllByStatusIn(List.of(SessionStatus.OUVERTE, SessionStatus.TIRAGE_EFFECTUE, SessionStatus.EN_COURS)))
                .thenReturn(List.of(session));
        when(sessions.findForUpdate(session.getId())).thenReturn(Optional.of(session));

        service.processDueSessions();
        assertEquals(SessionStatus.TIRAGE_EFFECTUE, session.getStatus());
        assertEquals(List.of(studentId), session.getSelectedUserIds());
    }

    @Test
    void superadminCanLaunchDemoSessionWithRegisteredParticipants() {
        ReflectionTestUtils.setField(service, "demoEnabled", true);
        session.addRegistration(studentId);
        when(identities.authorization(hostId))
                .thenReturn(new SessionIdentityClient.Authorization(hostId, "SUPERADMIN", "VALIDE"));

        service.launchDemoSession(identity(hostId), session.getId());

        assertEquals(SessionStatus.EN_COURS, session.getStatus());
        assertEquals(List.of(studentId), session.getSelectedUserIds());
        assertEquals(now.minusSeconds(1), session.getStartsAt());
        assertEquals(now.plusSeconds(3600), session.getEndsAt());
    }

    @Test
    void demoSessionLaunchIsDisabledByDefault() {
        when(identities.authorization(hostId))
                .thenReturn(new SessionIdentityClient.Authorization(hostId, "SUPERADMIN", "VALIDE"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.launchDemoSession(identity(hostId), session.getId()));

        assertEquals(403, exception.getStatusCode().value());
    }

    @Test
    void organizerCanRecordPresentAndAbsentSelectedParticipantsAfterSessionEnds() {
        session.selectParticipants(List.of(studentId, outsiderId));
        session.complete();
        when(identities.authorization(hostId))
                .thenReturn(new SessionIdentityClient.Authorization(hostId, "SUPERADMIN", "VALIDE"));
        when(jdbc.queryForMap(org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.eq(session.getId())))
                .thenReturn(Map.of("recorded", 2L, "present_count", 1L));

        Map<String, Object> result = service.markAttendance(identity(hostId), session.getId(), List.of(studentId));

        assertEquals(2L, result.get("recorded"));
        assertEquals(1L, result.get("present"));
        verify(audit).record(hostId, "SESSION_ATTENDANCE_RECORDED", "study_session", session.getId(), "participants=2");
        verify(jdbc, org.mockito.Mockito.times(2)).update(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.eq(session.getId()), org.mockito.ArgumentMatchers.any(UUID.class),
                org.mockito.ArgumentMatchers.anyBoolean(), org.mockito.ArgumentMatchers.eq(hostId),
                org.mockito.ArgumentMatchers.eq(now));
    }

    @Test
    void organizerCanReadPersistedAttendanceForSelectedParticipants() {
        session.selectParticipants(List.of(studentId));
        session.complete();
        when(sessions.findById(session.getId())).thenReturn(Optional.of(session));
        when(identities.authorization(hostId))
                .thenReturn(new SessionIdentityClient.Authorization(hostId, "SUPERADMIN", "VALIDE"));
        doReturn(List.of()).when(jdbc).query(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.<RowMapper<?>>any(), org.mockito.ArgumentMatchers.eq(session.getId()));

        StudySessionService.AttendanceReport result = service.attendanceForOrganizer(identity(hostId), session.getId());

        assertFalse(result.recorded());
        assertEquals(1, result.participants().size());
        assertEquals(studentId, result.participants().getFirst().userId());
        assertEquals("Utilisateur", result.participants().getFirst().name());
        assertNull(result.participants().getFirst().present());
    }

    private Jwt identity(UUID userId) {
        return Jwt.withTokenValue("test-token").header("alg", "none")
                .claim("sub", userId.toString()).build();
    }
}