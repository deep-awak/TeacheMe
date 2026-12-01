package com.teachme.education.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuditService {
    private final JdbcTemplate jdbc;
    private final AuthAuthorizationClient authorization;
    private final Clock clock;

    @Transactional
    public void record(UUID actorId, String action, String resourceType, String resourceId, String details) {
        jdbc.update("""
                INSERT INTO audit_events(id, actor_id, action, resource_type, resource_id, details, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), actorId, truncate(action, 80), truncate(resourceType, 80),
                truncate(resourceId, 120), truncate(details, 500), clock.instant());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listForAdministrator(Jwt identity) {
        UUID actorId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(actorId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le journal d’audit est réservé au superadmin.");
        }
        return jdbc.query("""
                SELECT id, actor_id, action, resource_type, resource_id, details, occurred_at
                FROM audit_events ORDER BY occurred_at DESC LIMIT 200
                """, (rs, row) -> Map.of(
                "id", rs.getObject("id", UUID.class),
                "actorId", rs.getObject("actor_id", UUID.class),
                "action", rs.getString("action"),
                "resourceType", rs.getString("resource_type"),
                "resourceId", rs.getString("resource_id") == null ? "" : rs.getString("resource_id"),
                "details", rs.getString("details"),
                "occurredAt", rs.getTimestamp("occurred_at").toInstant()
        ));
    }

    private UUID userId(Jwt identity) {
        try {
            return UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
    }

    private String truncate(String value, int maxLength) {
        if (value == null) return "";
        return value.length() <= maxLength ? value : value.substring(0, maxLength);
    }
}