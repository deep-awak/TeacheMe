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
@Table(name = "google_calendar_credentials")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoogleCalendarCredential {
    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "encrypted_refresh_token", nullable = false, columnDefinition = "text")
    private String encryptedRefreshToken;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static GoogleCalendarCredential create(UUID userId, String encryptedRefreshToken) {
        GoogleCalendarCredential credential = new GoogleCalendarCredential();
        credential.userId = userId;
        credential.encryptedRefreshToken = encryptedRefreshToken;
        credential.updatedAt = Instant.now();
        return credential;
    }

    public void update(String encryptedRefreshToken) {
        this.encryptedRefreshToken = encryptedRefreshToken;
        this.updatedAt = Instant.now();
    }
}