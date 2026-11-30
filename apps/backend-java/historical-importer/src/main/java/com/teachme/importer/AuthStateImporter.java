package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Locale;

final class AuthStateImporter {
    private final LegacySnapshot snapshot;

    AuthStateImporter(LegacySnapshot snapshot) { this.snapshot = snapshot; }

    void importState(DatabaseConnection target) throws SQLException {
        try (Connection connection = DriverManager.getConnection(target.url(), target.user(), target.password())) {
            connection.setAutoCommit(false);
            try {
                for (JsonNode user : snapshot.elements(snapshot.array("users"))) importUser(connection, user);
                connection.commit();
            } catch (Exception exception) {
                connection.rollback();
                if (exception instanceof SQLException sqlException) throw sqlException;
                throw new IllegalStateException("L’import des comptes a échoué.", exception);
            }
        }
    }

    private void importUser(Connection connection, JsonNode user) throws SQLException {
        String id = ImportSupport.value(snapshot, user, "id");
        String email = ImportSupport.value(snapshot, user, "emailFoyer", "").trim().toLowerCase(Locale.ROOT);
        String username = ImportSupport.value(snapshot, user, "identifiant", "").trim().toLowerCase(Locale.ROOT);
        String name = ImportSupport.value(snapshot, user, "nomComplet", "").trim();
        String role = ImportSupport.value(snapshot, user, "role", "ETUDIANT_BENEFICIAIRE");
        String status = ImportSupport.value(snapshot, user, "statut", "EN_ATTENTE");
        boolean verified = user.hasNonNull("emailVerifiedAt") || !snapshot.bool(user, "requiresEmailVerification", true);
        Instant createdAt = snapshot.instant(user, "createdAt", Instant.now());
        ImportSupport.execute(connection, """
                INSERT INTO auth_users(id, google_subject, email, identifiant, full_name, role, account_status, email_verified, created_at, updated_at)
                VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (id) DO NOTHING
                """, snapshot.userUuid(id), email, username, name, role, status, verified, createdAt, createdAt);
    }
}