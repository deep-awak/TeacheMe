package com.teachme.sessions.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "google_calendar_oauth_states")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoogleCalendarOAuthState {
    @Id
    @Column(name = "state_hash", nullable = false, length = 64)
    private String stateHash;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    public static GoogleCalendarOAuthState create(String stateHash, UUID userId, Instant expiresAt) {
        GoogleCalendarOAuthState state = new GoogleCalendarOAuthState();
        state.stateHash = stateHash;
        state.userId = userId;
        state.expiresAt = expiresAt;
        return state;
    }
}