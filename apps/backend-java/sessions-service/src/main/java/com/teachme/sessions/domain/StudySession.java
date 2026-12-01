package com.teachme.sessions.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "study_sessions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudySession {
    @Id
    @Column(length = 40)
    private String id;

    @Column(name = "organizer_id", nullable = false)
    private UUID organizerId;

    @Column(name = "primary_class_id", nullable = false, length = 64)
    private String primaryClassId;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_target_classes", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "class_id", nullable = false, length = 64)
    private List<String> targetClassIds = new ArrayList<>();

    @Column(nullable = false, length = 60)
    private String subject;

    @Column(nullable = false, length = 140)
    private String theme;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    @Column(nullable = false)
    private int capacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private SessionStatus status;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_registrations", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "user_id", nullable = false)
    private List<UUID> registeredUserIds = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_selected_participants", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "user_id", nullable = false)
    private List<UUID> selectedUserIds = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_invitations", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "user_id", nullable = false)
    private List<UUID> invitedUserIds = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_accepted_invitations", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "user_id", nullable = false)
    private List<UUID> acceptedInviteIds = new ArrayList<>();

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "session_declined_invitations", joinColumns = @JoinColumn(name = "session_id"))
    @OrderColumn(name = "position")
    @Column(name = "user_id", nullable = false)
    private List<UUID> declinedInviteIds = new ArrayList<>();

    @Column(name = "calendar_event_id", length = 128)
    private String calendarEventId;

    @Column(name = "meet_url", length = 500)
    private String meetUrl;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Version
    private long version;

    public static StudySession create(
            String id,
            UUID organizerId,
            List<String> classIds,
            String subject,
            String theme,
            Instant startsAt,
            Instant endsAt,
            int capacity,
            Instant createdAt
    ) {
        StudySession session = new StudySession();
        session.id = id;
        session.organizerId = organizerId;
        session.primaryClassId = classIds.getFirst();
        session.targetClassIds = new ArrayList<>(classIds);
        session.subject = subject;
        session.theme = theme;
        session.startsAt = startsAt;
        session.endsAt = endsAt;
        session.capacity = capacity;
        session.status = SessionStatus.OUVERTE;
        session.createdAt = createdAt;
        return session;
    }

    public void addRegistration(UUID userId) {
        if (!registeredUserIds.contains(userId)) registeredUserIds.add(userId);
    }

    public void invite(UUID userId) {
        if (!invitedUserIds.contains(userId)) invitedUserIds.add(userId);
    }

    public void respondToInvitation(UUID userId, boolean accepted) {
        acceptedInviteIds.remove(userId);
        declinedInviteIds.remove(userId);
        if (accepted) {
            if (!registeredUserIds.contains(userId) && registeredUserIds.size() < capacity) addRegistration(userId);
            acceptedInviteIds.add(userId);
        } else {
            declinedInviteIds.add(userId);
        }
    }

    public void selectParticipants(List<UUID> userIds) {
        selectedUserIds = new ArrayList<>(userIds.subList(0, Math.min(capacity, userIds.size())));
        status = SessionStatus.TIRAGE_EFFECTUE;
    }

    public void launchDemo(List<UUID> userIds, Instant now) {
        selectedUserIds = new ArrayList<>(userIds.subList(0, Math.min(capacity, userIds.size())));
        startsAt = now.minusSeconds(1);
        endsAt = now.plusSeconds(3600);
        status = SessionStatus.EN_COURS;
    }

    public void start() {
        if (status == SessionStatus.TIRAGE_EFFECTUE) status = SessionStatus.EN_COURS;
    }

    public void complete() {
        if (status != SessionStatus.ANNULEE) status = SessionStatus.TERMINEE;
    }

    public void cancel() {
        status = SessionStatus.ANNULEE;
    }

    public void attachCalendarEvent(String eventId, String videoUrl) {
        calendarEventId = eventId;
        meetUrl = videoUrl;
    }
}