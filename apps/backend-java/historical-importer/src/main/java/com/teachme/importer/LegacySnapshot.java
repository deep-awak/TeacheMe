package com.teachme.importer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.postgresql.util.PGobject;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

final class LegacySnapshot {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final HttpClient PUBLIC_MEDIA_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
    private final JsonNode root;
    private final Path uploadsDirectory;
    private final Path targetStorageDirectory;
    private final String targetBulletinEncryptionKey;
    private final String legacyBulletinEncryptionKey;

    LegacySnapshot(JsonNode root, Path uploadsDirectory, Path targetStorageDirectory) {
        this(root, uploadsDirectory, targetStorageDirectory,
                System.getenv().getOrDefault("BULLETIN_ENCRYPTION_KEY", ""),
                System.getenv().getOrDefault("LEGACY_BULLETIN_ENCRYPTION_KEY", ""));
    }

    LegacySnapshot(JsonNode root, Path uploadsDirectory, Path targetStorageDirectory,
                   String targetBulletinEncryptionKey, String legacyBulletinEncryptionKey) {
        this.root = root;
        this.uploadsDirectory = uploadsDirectory.toAbsolutePath().normalize();
        this.targetStorageDirectory = targetStorageDirectory.toAbsolutePath().normalize();
        this.targetBulletinEncryptionKey = targetBulletinEncryptionKey;
        this.legacyBulletinEncryptionKey = legacyBulletinEncryptionKey;
    }

    JsonNode root() { return root; }
    JsonNode array(String key) { return root.path(key).isArray() ? root.path(key) : JSON.createArrayNode(); }
    String text(JsonNode node, String key) { return text(node.path(key)); }
    String text(JsonNode node, String key, String fallback) { String value = text(node.path(key)); return value == null || value.isBlank() ? fallback : value; }
    String text(JsonNode node) { return node == null || node.isNull() ? null : node.asText(); }
    boolean bool(JsonNode node, String key, boolean fallback) { return node.hasNonNull(key) ? node.path(key).asBoolean(fallback) : fallback; }
    int integer(JsonNode node, String key, int fallback) { return node.hasNonNull(key) ? node.path(key).asInt(fallback) : fallback; }
    double decimal(JsonNode node, String key, double fallback) { return node.hasNonNull(key) ? node.path(key).asDouble(fallback) : fallback; }
    Instant instant(JsonNode node, String key, Instant fallback) {
        String value = text(node, key);
        if (value == null || value.isBlank()) return fallback;
        try { return Instant.parse(value); }
        catch (RuntimeException exception) { throw new IllegalArgumentException("Date historique invalide pour " + key + ": " + value, exception); }
    }
    String json(JsonNode node) {
        try { return JSON.writeValueAsString(node == null || node.isMissingNode() || node.isNull() ? JSON.createArrayNode() : node); }
        catch (IOException exception) { throw new IllegalStateException("Impossible de sérialiser le snapshot JSON.", exception); }
    }
    PGobject jsonb(JsonNode node) {
        try {
            PGobject value = new PGobject();
            value.setType("jsonb");
            value.setValue(json(node));
            return value;
        } catch (Exception exception) { throw new IllegalStateException("JSONB historique invalide.", exception); }
    }

    UUID userUuid(JsonNode node, String key) { return userUuid(text(node, key)); }
    UUID userUuid(String value) {
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Identifiant utilisateur historique absent.");
        String uuidText = value.startsWith("usr-") ? value.substring(4) : value;
        try { return UUID.fromString(uuidText); }
        catch (IllegalArgumentException ignored) {
            return UUID.nameUUIDFromBytes(value.getBytes(StandardCharsets.UTF_8));
        }
    }

    List<JsonNode> elements(JsonNode node) {
        List<JsonNode> values = new ArrayList<>();
        if (node != null && node.isArray()) node.forEach(values::add);
        return values;
    }

    byte[] localFile(String storageKey) {
        if (storageKey == null || storageKey.isBlank()) return null;
        Path path = uploadsDirectory.resolve(Path.of(storageKey).getFileName()).normalize();
        if (!path.startsWith(uploadsDirectory) || !Files.isRegularFile(path)) return null;
        try { return Files.readAllBytes(path); }
        catch (IOException exception) { throw new IllegalStateException("Fichier historique illisible : " + path.getFileName(), exception); }
    }

    void copyCourseAsset(String storageKey, byte[] bytes) {
        if (storageKey == null || storageKey.isBlank() || bytes == null) return;
        Path relative = Path.of(storageKey).normalize();
        if (relative.isAbsolute() || relative.startsWith("..")) throw new IllegalArgumentException("Clé de stockage cible invalide.");
        Path path = targetStorageDirectory.resolve(relative).normalize();
        if (!path.startsWith(targetStorageDirectory) || path.equals(targetStorageDirectory)) throw new IllegalArgumentException("Clé de stockage cible invalide.");
        try {
            Files.createDirectories(path.getParent());
            if (!Files.exists(path)) Files.write(path, bytes);
        } catch (IOException exception) { throw new IllegalStateException("Impossible de copier une pièce jointe de cours.", exception); }
    }

    byte[] downloadLegacyPublicMedia(String source, long maxBytes) {
        if (source == null || source.isBlank() || maxBytes < 1 || maxBytes >= Integer.MAX_VALUE) return null;
        try {
            URI uri = URI.create(trustedLegacyPublicMediaUrl(source));
            HttpRequest request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(20))
                    .header("User-Agent", "TeachMe-Historical-Importer").GET().build();
            HttpResponse<java.io.InputStream> response = PUBLIC_MEDIA_CLIENT.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (java.io.InputStream body = response.body()) {
                if (response.statusCode() != 200) return null;
                long contentLength = response.headers().firstValueAsLong("Content-Length").orElse(-1);
                if (contentLength > maxBytes) return null;
                byte[] content = body.readNBytes((int) maxBytes + 1);
                return content.length == 0 || content.length > maxBytes ? null : content;
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception exception) {
            return null;
        }
    }

    String trustedLegacyPublicMediaUrl(String source) {
        if (source == null || source.isBlank()) return null;
        String url = source.startsWith("github:") ? source.substring("github:".length()) : source;
        try {
            URI uri = URI.create(url);
            if ("https".equalsIgnoreCase(uri.getScheme()) && "raw.githubusercontent.com".equalsIgnoreCase(uri.getHost())
                    && uri.getRawUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443)) return uri.toString();
        } catch (RuntimeException ignored) {
            return null;
        }
        return null;
    }

    EncryptedBulletin encryptBulletin(String legacyPayload) {
        String plaintext = decryptLegacyBulletin(legacyPayload);
        try {
            byte[] encrypted = encryptBytes(plaintext.getBytes(StandardCharsets.UTF_8));
            return new EncryptedBulletin(Base64.getEncoder().encodeToString(encrypted), legacyFingerprint(legacyPayload));
        } catch (Exception exception) { throw new IllegalStateException("Impossible de rechiffrer un bulletin historique.", exception); }
    }

    byte[] encryptAttachment(byte[] plaintext) {
        return encryptBytes(plaintext);
    }

    private byte[] encryptBytes(byte[] plaintext) {
        try {
            byte[] nonce = new byte[12];
            RANDOM.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(keyBytes(targetBulletinEncryptionKey), "AES"), new GCMParameterSpec(128, nonce));
            byte[] encrypted = cipher.doFinal(plaintext);
            return ByteBuffer.allocate(nonce.length + encrypted.length).put(nonce).put(encrypted).array();
        } catch (Exception exception) { throw new IllegalStateException("Impossible de rechiffrer les données historiques.", exception); }
    }

    private String decryptLegacyBulletin(String payload) {
        String[] parts = payload == null ? new String[0] : payload.split("\\.");
        if (parts.length != 4 || !"v1".equals(parts[0])) throw new IllegalArgumentException("Format de bulletin historique invalide.");
        try {
            byte[] oldKey = keyBytes(legacyBulletinEncryptionKey);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(oldKey, "AES"), new GCMParameterSpec(128, Base64.getDecoder().decode(parts[1])));
            byte[] ciphertext = Base64.getDecoder().decode(parts[3]);
            byte[] tag = Base64.getDecoder().decode(parts[2]);
            byte[] combined = ByteBuffer.allocate(ciphertext.length + tag.length).put(ciphertext).put(tag).array();
            return new String(cipher.doFinal(combined), StandardCharsets.UTF_8);
        } catch (Exception exception) { throw new IllegalStateException("Impossible de déchiffrer un bulletin historique; vérifiez LEGACY_BULLETIN_ENCRYPTION_KEY.", exception); }
    }

    private byte[] keyBytes(String configured) {
        String value = configured;
        if (value.isBlank()) value = Base64.getEncoder().encodeToString(sha256Bytes("teachme-enfants-du-soleil-local-dev-bulletin-key".getBytes(StandardCharsets.UTF_8)));
        byte[] key = Base64.getDecoder().decode(value);
        if (key.length != 32) throw new IllegalArgumentException("Les clés de bulletin doivent encoder exactement 32 octets.");
        return key;
    }

    private static String sha256(byte[] input) { return java.util.HexFormat.of().formatHex(sha256Bytes(input)); }
    private static String legacyFingerprint(String payload) { return sha256(payload.getBytes(StandardCharsets.UTF_8)).substring(0, 12).toUpperCase(java.util.Locale.ROOT); }
    private static byte[] sha256Bytes(byte[] input) {
        try { return MessageDigest.getInstance("SHA-256").digest(input); }
        catch (Exception exception) { throw new IllegalStateException("SHA-256 indisponible.", exception); }
    }

    void validate() {
        if (!root.isObject()) throw new IllegalArgumentException("Le snapshot doit être un objet TeachMeDatabase JSON.");
        JsonNode users = array("users");
        java.util.Set<String> userIds = new java.util.HashSet<>();
        for (JsonNode user : users) {
            String id = text(user, "id");
            UUID uuid = userUuid(id);
            if (!userIds.add(uuid.toString())) throw new IllegalArgumentException("Deux utilisateurs partagent le même identifiant stable : " + id);
            required(user, "identifiant");
            required(user, "emailFoyer");
            required(user, "nomComplet");
            if (!List.of("SUPERADMIN", "ETUDIANT_BENEFICIAIRE", "ETUDIANT_EXTERNE").contains(text(user, "role"))) {
                throw new IllegalArgumentException("Rôle historique non pris en charge pour " + id);
            }
            String status = text(user, "statut");
            if (status != null && !List.of("EN_ATTENTE", "VALIDE", "SUSPENDU").contains(status)) {
                throw new IllegalArgumentException("Statut historique non pris en charge pour " + id);
            }
        }
        for (String collection : List.of("classes", "courses", "resources", "libraryFolders", "sessions", "feedbacks", "bulletins",
                "bulletinAudits", "eventProposals", "classGroups", "communityPosts", "globalPublications", "delegateElections",
                "profileBadges", "assessments", "officialPrograms", "officialProgramChunks", "learningProgress")) {
            if (!root.path(collection).isMissingNode() && !root.path(collection).isArray()) {
                throw new IllegalArgumentException("La propriété historique " + collection + " doit être un tableau.");
            }
        }
        if (!array("bulletins").isEmpty()) {
            keyBytes(targetBulletinEncryptionKey);
            if (!legacyBulletinEncryptionKey.isBlank()) keyBytes(legacyBulletinEncryptionKey);
            for (JsonNode bulletin : elements(array("bulletins"))) {
                decryptLegacyBulletin(required(bulletin, "encryptedPayload"));
            }
        }
    }

    String summary(String mode) {
        return mode + " du snapshot: users=%d, classes=%d, courses=%d, sessions=%d, communityPosts=%d, globalPublications=%d, resources=%d, bulletins=%d, assessments=%d"
                .formatted(array("users").size(), array("classes").size(), array("courses").size(), array("sessions").size(),
                        array("communityPosts").size(), array("globalPublications").size(), array("resources").size(),
                        array("bulletins").size(), array("assessments").size());
    }

    private static String required(JsonNode node, String key) {
        String value = node.path(key).asText(null);
        if (value == null || value.isBlank()) throw new IllegalArgumentException("Champ historique requis manquant : " + key);
        return value;
    }

    record EncryptedBulletin(String payload, String fingerprint) { }
}