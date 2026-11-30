package com.teachme.sessions.controller;

import com.teachme.sessions.dto.CreateSessionRequest;
import com.teachme.sessions.dto.SessionFeedbackRequest;
import com.teachme.sessions.dto.SessionResponse;
import com.teachme.sessions.service.GoogleCalendarService;
import com.teachme.sessions.service.StudySessionService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
public class SessionsController {
    private final StudySessionService sessions;
    private final GoogleCalendarService calendar;

    public SessionsController(StudySessionService sessions, GoogleCalendarService calendar) {
        this.sessions = sessions;
        this.calendar = calendar;
    }

    @GetMapping("/api/sessions")
    public Map<String, Object> list(
            @AuthenticationPrincipal Jwt identity,
            @RequestParam(required = false) String statut,
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "20") int limit
    ) {
        return Map.of("sessions", sessions.listSessions(identity, statut, cursor, limit));
    }

    @PostMapping("/api/sessions/{id}/attendance")
    public Map<String, Object> markAttendance(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody MarkAttendanceRequest request
    ) {
        return sessions.markAttendance(identity, id, request.presentUserIds());
    }

    @GetMapping("/api/sessions/{id}/attendance")
    public StudySessionService.AttendanceReport attendanceForOrganizer(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id
    ) {
        return sessions.attendanceForOrganizer(identity, id);
    }

    @GetMapping("/api/sessions/attendance/me")
    public Map<String, Object> attendanceForCurrentUser(@AuthenticationPrincipal Jwt identity) {
        return sessions.attendanceForCurrentUser(identity);
    }

    @GetMapping("/api/sessions/admin/attendance-summary")
    public Map<String, Object> attendanceSummaryForAdministrator(@AuthenticationPrincipal Jwt identity) {
        return sessions.attendanceSummaryForAdministrator(identity);
    }

    @GetMapping("/api/sessions/admin/demo")
    public Map<String, Object> demoSessions(@AuthenticationPrincipal Jwt identity) {
        return sessions.demoSessions(identity);
    }

    @PostMapping("/api/sessions/admin/demo/{id}/launch")
    public Map<String, SessionResponse> launchDemoSession(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id
    ) {
        return Map.of("session", sessions.launchDemoSession(identity, id));
    }

    @PostMapping("/api/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, SessionResponse> create(
            @AuthenticationPrincipal Jwt identity,
            @Valid @RequestBody CreateSessionRequest request
    ) {
        return Map.of("session", sessions.createSession(identity, request));
    }

    @PatchMapping("/api/sessions/{id}")
    public Map<String, SessionResponse> update(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody CreateSessionRequest request
    ) {
        return Map.of("session", sessions.update(identity, id, request));
    }

    @DeleteMapping("/api/sessions/{id}")
    public Map<String, Boolean> delete(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        sessions.delete(identity, id);
        return Map.of("ok", true);
    }

    @PostMapping("/api/sessions/{id}/register")
    public Map<String, SessionResponse> register(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return Map.of("session", sessions.register(identity, id));
    }

    @PostMapping("/api/sessions/{id}/invite")
    public Map<String, SessionResponse> invite(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody InviteRequest request
    ) {
        return Map.of("session", sessions.invite(identity, id, request.userIds(), request.inviteAllClass()));
    }

    @PostMapping("/api/sessions/{id}/invitation-response")
    public Map<String, SessionResponse> invitationResponse(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody InvitationResponseRequest request
    ) {
        return Map.of("session", sessions.respondToInvitation(identity, id, request.response()));
    }

    @PatchMapping("/api/sessions/{id}/status")
    public Map<String, SessionResponse> status(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody StatusRequest request
    ) {
        return Map.of("session", sessions.cancel(identity, id));
    }

    @GetMapping("/api/sessions/{id}/feedback")
    public Map<String, Object> feedback(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return Map.of("feedbacks", sessions.listFeedback(identity, id));
    }

    @PostMapping("/api/sessions/{id}/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> submitFeedback(
            @AuthenticationPrincipal Jwt identity,
            @PathVariable String id,
            @Valid @RequestBody SessionFeedbackRequest request
    ) {
        return Map.of("feedback", sessions.submitFeedback(identity, id, request));
    }

    @PostMapping("/api/sessions/{id}/calendar/sync")
    public Map<String, SessionResponse> syncMeeting(@AuthenticationPrincipal Jwt identity, @PathVariable String id) {
        return Map.of("session", sessions.syncMeeting(identity, id));
    }

    @GetMapping("/api/sessions/calendar/connect")
    public Map<String, String> connectCalendar(@AuthenticationPrincipal Jwt identity) {
        return Map.of("authorizationUrl", sessions.calendarAuthorizationUrl(identity));
    }

    @GetMapping("/api/sessions/calendar/status")
    public Map<String, Boolean> calendarStatus(@AuthenticationPrincipal Jwt identity) {
        return Map.of("connected", sessions.isCalendarConnected(identity));
    }

    @DeleteMapping("/api/sessions/calendar/connection")
    public Map<String, Boolean> disconnectCalendar(@AuthenticationPrincipal Jwt identity) {
        sessions.disconnectCalendar(identity);
        return Map.of("ok", true);
    }

    @GetMapping("/api/sessions/calendar/callback")
    public void calendarCallback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error,
            HttpServletResponse response
    ) throws IOException {
        response.sendRedirect(calendar.completeConsent(code, state, error));
    }

    private UUID userId(Jwt identity) {
        try {
            return UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
    }

    public record InviteRequest(
            @Size(max = 200) List<UUID> userIds,
            Boolean inviteAllClass
    ) {
        public InviteRequest {
            if (userIds == null && !Boolean.TRUE.equals(inviteAllClass)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sélectionnez une personne ou toute une classe.");
            }
            if ((userIds == null || userIds.isEmpty()) && !Boolean.TRUE.equals(inviteAllClass)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sélectionnez une personne ou toute une classe.");
            }
        }
    }

    public record InvitationResponseRequest(@NotBlank @Size(max = 16) String response) {
    }

    public record StatusRequest(@NotBlank @Size(max = 16) String statut) {
        public StatusRequest {
            if (!"ANNULEE".equals(statut)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seul le statut ANNULEE est autorisé.");
            }
        }
    }

    public record MarkAttendanceRequest(
            @jakarta.validation.constraints.NotNull @Size(max = 200) List<@jakarta.validation.constraints.NotNull UUID> presentUserIds
    ) {
    }
}