package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;
import org.postgresql.util.PGobject;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;
import java.nio.charset.StandardCharsets;

final class ImportSupport {
    private ImportSupport() { }

    static int execute(Connection connection, String sql, Object... values) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int index = 0; index < values.length; index++) {
                Object value = values[index];
                if (value instanceof Instant instant) statement.setTimestamp(index + 1, Timestamp.from(instant));
                else statement.setObject(index + 1, value);
            }
            return statement.executeUpdate();
        }
    }

    static String value(LegacySnapshot snapshot, JsonNode node, String key) {
        return snapshot.text(node, key);
    }

    static String value(LegacySnapshot snapshot, JsonNode node, String key, String fallback) {
        return snapshot.text(node, key, fallback);
    }

    static UUID uuid(LegacySnapshot snapshot, JsonNode node, String key) {
        String value = snapshot.text(node, key);
        return value == null || value.isBlank() ? null : snapshot.userUuid(value);
    }

    static UUID uuid(LegacySnapshot snapshot, String value) {
        return value == null || value.isBlank() ? null : snapshot.userUuid(value);
    }

    static Instant instant(LegacySnapshot snapshot, JsonNode node, String key) {
        return snapshot.instant(node, key, Instant.now());
    }

    static Instant instant(LegacySnapshot snapshot, JsonNode node, String key, Instant fallback) {
        return snapshot.instant(node, key, fallback);
    }

    static PGobject jsonb(LegacySnapshot snapshot, JsonNode node) {
        return snapshot.jsonb(node);
    }

    static String nonBlank(String value, String fallback) { return value == null || value.isBlank() ? fallback : value; }

    static String boundedId(String value, int maxLength) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Identifiant historique absent.");
        if (value.length() <= maxLength) return value;
        String hash = UUID.nameUUIDFromBytes(value.getBytes(StandardCharsets.UTF_8)).toString().replace("-", "");
        String prefix = "legacy-";
        return prefix + hash.substring(0, maxLength - prefix.length());
    }
}