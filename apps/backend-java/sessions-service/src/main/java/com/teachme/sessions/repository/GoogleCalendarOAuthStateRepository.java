package com.teachme.sessions.repository;

import com.teachme.sessions.domain.GoogleCalendarOAuthState;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface GoogleCalendarOAuthStateRepository extends JpaRepository<GoogleCalendarOAuthState, String> {
    void deleteAllByExpiresAtBefore(Instant instant);
}