package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

final class SessionsStateImporter {
    private final LegacySnapshot snapshot;
    private final Map<String, String> classIds;

    SessionsStateImporter(LegacySnapshot snapshot, Map<String, String> classIds) {
        this.snapshot = snapshot;
        this.classIds = classIds;
    }

    void importState(DatabaseConnection target) throws SQLException {
        try (Connection connection = DriverManager.getConnection(target.url(), target.user(), target.password())) {
            connection.setAutoCommit(false);
            try {
                for (JsonNode session : snapshot.elements(snapshot.array("sessions"))) importSession(connection, session);
                for (JsonNode feedback : snapshot.elements(snapshot.array("feedbacks"))) importFeedback(connection, feedback);
                connection.commit();
            } catch (Exception exception) {
                connection.rollback();
                if (exception instanceof SQLException sqlException) throw sqlException;
                throw new IllegalStateException("L’import des données Sessions a échoué.", exception);
            }
        }
    }

    private void importSession(Connection connection, JsonNode session) throws SQLException {
        String id = ImportSupport.boundedId(ImportSupport.value(snapshot, session, "id"), 40);
        String primaryClass = mapClassId(ImportSupport.value(snapshot, session, "classeId"));
        List<String> targetClasses = classIds(session);
        if (primaryClass == null && !targetClasses.isEmpty()) primaryClass = targetClasses.getFirst();
        if (primaryClass == null) throw new IllegalArgumentException("Une séance historique ne possède aucune classe cible : " + id);
        Instant startsAt = snapshot.instant(session, "dateHeure", Instant.now());
        int duration = snapshot.integer(session, "dureeMinutes", 60);
        Instant endsAt = snapshot.instant(session, "dateFin", startsAt.plusSeconds(Math.max(30, duration) * 60L));
        int capacity = Math.max(5, Math.min(10, snapshot.integer(session, "nbPlaces", 5)));
        String status = ImportSupport.value(snapshot, session, "statut", "OUVERTE");
        if (!Set.of("OUVERTE", "TIRAGE_EFFECTUE", "EN_COURS", "TERMINEE", "ANNULEE").contains(status)) status = "OUVERTE";
        UUID organizerId = snapshot.userUuid(session, "animateurId");
        ImportSupport.execute(connection, """
                INSERT INTO study_sessions(id, organizer_id, primary_class_id, subject, theme, starts_at, ends_at, capacity, status,
                    calendar_event_id, meet_url, created_at, version)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, 0) ON CONFLICT (id) DO NOTHING
                """, id, organizerId, primaryClass, boundedText(ImportSupport.value(snapshot, session, "matiere", "Général"), 60),
                boundedText(ImportSupport.value(snapshot, session, "theme", "Séance d’étude"), 140), startsAt, endsAt, capacity, status,
                snapshot.instant(session, "createdAt", Instant.now()));

        int position = 0;
        for (String classId : targetClasses) {
            ImportSupport.execute(connection, "INSERT INTO session_target_classes(session_id, position, class_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                    id, position++, classId);
        }
        insertUserList(connection, id, "session_registrations", "inscritsIds", session);
        insertUserList(connection, id, "session_selected_participants", "selectionnesIds", session);
        insertUserList(connection, id, "session_invitations", "invitedIds", session);
        insertUserList(connection, id, "session_accepted_invitations", "acceptedInviteIds", session);
        insertUserList(connection, id, "session_declined_invitations", "declinedInviteIds", session);
    }

    private List<String> classIds(JsonNode session) {
        List<String> result = new ArrayList<>();
        for (JsonNode value : snapshot.elements(session.path("classeIds"))) {
            String id = snapshot.text(value);
            if (id != null && !id.isBlank()) {
                String mapped = mapClassId(id);
                if (!result.contains(mapped)) result.add(mapped);
            }
        }
        if (result.isEmpty()) {
            String primary = ImportSupport.value(snapshot, session, "classeId");
            if (primary != null) result.add(mapClassId(primary));
        }
        return result;
    }

    private String mapClassId(String sourceId) {
        if (sourceId == null) return null;
        return classIds.getOrDefault(sourceId, sourceId);
    }

    private void insertUserList(Connection connection, String sessionId, String table, String field, JsonNode session) throws SQLException {
        if (!Set.of("session_registrations", "session_selected_participants", "session_invitations",
                "session_accepted_invitations", "session_declined_invitations").contains(table)) {
            throw new IllegalArgumentException("Table d’inscription non autorisée.");
        }
        int position = 0;
        for (JsonNode user : snapshot.elements(session.path(field))) {
            UUID userId = snapshot.userUuid(snapshot.text(user));
            ImportSupport.execute(connection, "INSERT INTO " + table + "(session_id, position, user_id) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                    sessionId, position++, userId);
        }
    }

    private void importFeedback(Connection connection, JsonNode feedback) throws SQLException {
        String id = ImportSupport.boundedId(ImportSupport.value(snapshot, feedback, "id"), 40);
        String sessionId = ImportSupport.boundedId(ImportSupport.value(snapshot, feedback, "sessionId"), 40);
        UUID authorId = snapshot.userUuid(feedback, "auteurId");
        UUID organizerId = snapshot.userUuid(feedback, "animateurId");
        int rating = Math.max(1, Math.min(5, snapshot.integer(feedback, "note", 5)));
        ImportSupport.execute(connection, """
                INSERT INTO session_feedback(id, session_id, author_id, author_name, organizer_id, rating, comment, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING
                """, id, sessionId, authorId, ImportSupport.value(snapshot, feedback, "auteurNom", "Étudiant"), organizerId,
                rating, ImportSupport.value(snapshot, feedback, "commentaire", ""),
                snapshot.instant(feedback, "createdAt", Instant.now()));
    }

    private static String boundedText(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max);
    }
}