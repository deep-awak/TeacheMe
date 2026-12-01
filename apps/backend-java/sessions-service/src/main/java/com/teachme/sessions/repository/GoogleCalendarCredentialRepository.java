package com.teachme.sessions.repository;

import com.teachme.sessions.domain.GoogleCalendarCredential;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface GoogleCalendarCredentialRepository extends JpaRepository<GoogleCalendarCredential, UUID> {
}