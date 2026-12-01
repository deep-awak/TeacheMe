package com.teachme.education.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.teachme.education.dto.ProfileLearningResponse;
import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class BulletinService {
    private static final long MAX_ATTACHMENT_SIZE = 10L * 1024 * 1024;
    private static final int GCM_NONCE_SIZE = 12;
    private static final Pattern SUBJECT_LINE = Pattern.compile("^\\s*(.+?)\\s*[:–-]\\s*(\\d{1,2}(?:[.,]\\d{1,2})?)\\s*(?:/\\s*20)?\\s*$");
    private final JdbcTemplate jdbc;
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${teachme.bulletins.encryption-key:}")
    private String encryptionKey;

    @Transactional
    public Map<String, Object> deposit(Jwt identity, Map<String, Object> request, MultipartFile attachment) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status()) || !"ETUDIANT_BENEFICIAIRE".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le dépôt de bulletin est réservé aux étudiants bénéficiaires de l’ONG.");
        }
        profiles.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Un profil élève est requis pour déposer un bulletin."));
        String period = requiredText(text(request, "periode"), 2, 60, "Période requise.");
        String establishment = requiredText(text(request, "etablissement"), 2, 100, "Établissement requis.");
        double average = decimal(request.get("moyenneGenerale"));
        if (!Double.isFinite(average) || average < 0 || average > 20) throw badRequest("La moyenne doit être comprise entre 0 et 20.");
        boolean repeat = bool(request.get("redoublement"), false);
        String subjects = requiredText(text(request, "matieresNotes"), 4, 1200, "Détail des notes requis.");
        String appreciation = optionalText(request.get("appreciation"), 500);
        if (!bool(request.get("consentementChiffrement"), false)) throw badRequest("Le consentement pour le chiffrement et la lecture par le responsable ONG est requis.");
        boolean profileConsent = bool(request.get("consentementProfil"), false);
        String plaintext;
        try {
            plaintext = objectMapper.writeValueAsString(linked("etablissement", establishment, "moyenneGenerale", average,
                    "redoublement", repeat, "matieresNotes", subjects, "appreciation", appreciation == null ? "" : appreciation));
        } catch (IOException exception) {
            throw new IllegalStateException("Impossible de préparer le bulletin au chiffrement.", exception);
        }
        String encryptedPayload = encryptText(plaintext);
        String fingerprint = sha256(plaintext.getBytes(StandardCharsets.UTF_8));

        byte[] encryptedAttachment = null;
        String attachmentName = null;
        if (attachment != null && !attachment.isEmpty()) {
            if (attachment.getSize() > MAX_ATTACHMENT_SIZE) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La pièce jointe dépasse la taille maximale autorisée.");
            byte[] content;
            try { content = attachment.getBytes(); }
            catch (IOException exception) { throw badRequest("Impossible de lire la pièce jointe."); }
            attachmentName = safeAttachmentName(attachment.getOriginalFilename());
            validateAttachment(attachmentName, content);
            encryptedAttachment = encryptBytes(content);
        }

        Instant now = clock.instant();
        String id = "bul-" + UUID.randomUUID();
        jdbc.update("""
                INSERT INTO student_bulletins(id, student_id, period, encrypted_payload, fingerprint,
                    encrypted_attachment, attachment_name, profile_summary_consent, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, id, userId, period, encryptedPayload, fingerprint, encryptedAttachment, attachmentName, profileConsent, now);
        audit.record(userId, "BULLETIN_DEPOSITED", "student_bulletin", id, "");
        Map<UUID, AuthAuthorizationClient.UserSummary> people = summaries(List.of(userId));
        people.putIfAbsent(userId, new AuthAuthorizationClient.UserSummary(userId,
                identity.getClaimAsString("name"), identity.getClaimAsString("identifiant"), access.role(), access.status()));
        return linked("bulletin", summary(new BulletinRow(id, userId, period, encryptedPayload, fingerprint,
                attachmentName != null, attachmentName, profileConsent, now), people));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> list(Jwt identity) {
        UUID actorId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(actorId);
        if (!"VALIDE".equals(access.status())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé avant cette action.");
        List<BulletinRow> bulletins = "SUPERADMIN".equals(access.role())
                ? rows("SELECT * FROM student_bulletins ORDER BY created_at DESC")
                : rows("SELECT * FROM student_bulletins WHERE student_id = ? ORDER BY created_at DESC", actorId);
        Map<UUID, AuthAuthorizationClient.UserSummary> people = summaries(bulletins.stream().map(BulletinRow::studentId).toList());
        return linked("bulletins", bulletins.stream().map(bulletin -> summary(bulletin, people)).toList());
    }

    @Transactional(readOnly = true)
    public List<ProfileLearningResponse.BulletinSummary> profileBulletins(Jwt identity) {
        UUID userId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé pour consulter le profil d’apprentissage.");
        List<BulletinRow> consented = rows("""
                SELECT * FROM student_bulletins WHERE student_id = ? AND profile_summary_consent = TRUE
                ORDER BY created_at ASC
                """, userId);
        return consented.stream().map(this::profileBulletin).toList();
    }

    @Transactional
    public Map<String, Object> decrypt(Jwt identity, String bulletinId) {
        UUID adminId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(adminId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Déchiffrement strictement réservé au superadmin de l’ONG.");
        }
        List<BulletinRow> rows = jdbc.query("SELECT * FROM student_bulletins WHERE id = ? FOR UPDATE", this::bulletinRow, bulletinId);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bulletin introuvable.");
        BulletinRow row = rows.getFirst();
        Map<String, Object> payload;
        try {
            payload = objectMapper.readValue(decryptText(row.encryptedPayload()), objectMapper.getTypeFactory().constructMapType(LinkedHashMap.class, String.class, Object.class));
        } catch (IOException exception) {
            throw new IllegalStateException("Le bulletin chiffré est illisible.", exception);
        }
        AuthAuthorizationClient.UserSummary admin = authorization.userSummaries(List.of(adminId)).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Le service Auth n’a pas répondu."));
        jdbc.update("INSERT INTO bulletin_decryption_audits(id, bulletin_id, administrator_id, accessed_at) VALUES (?, ?, ?, ?)",
                "aud-" + UUID.randomUUID(), bulletinId, adminId, clock.instant());
        audit.record(adminId, "BULLETIN_DECRYPTED", "student_bulletin", bulletinId, "");
        Map<UUID, AuthAuthorizationClient.UserSummary> people = summaries(List.of(row.studentId()));
        Map<String, Object> result = summary(row, people);
        result.put("etablissement", payload.get("etablissement"));
        result.put("moyenneGenerale", payload.get("moyenneGenerale"));
        result.put("redoublement", payload.get("redoublement"));
        result.put("matieresNotes", payload.get("matieresNotes"));
        result.put("appreciation", payload.getOrDefault("appreciation", ""));
        result.put("superadminIdentifiant", admin.identifiant());
        return linked("bulletin", result);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> audits(Jwt identity) {
        UUID adminId = userId(identity);
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(adminId);
        if (!"VALIDE".equals(access.status()) || !"SUPERADMIN".equals(access.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Journal d’audit réservé au superadmin.");
        }
        List<AuditRow> audits = jdbc.query("""
                SELECT a.id, a.bulletin_id, a.administrator_id, a.accessed_at, b.student_id, b.period
                FROM bulletin_decryption_audits a JOIN student_bulletins b ON b.id = a.bulletin_id
                ORDER BY a.accessed_at DESC
                """, (rs, row) -> new AuditRow(rs.getString("id"), rs.getString("bulletin_id"),
                rs.getObject("administrator_id", UUID.class), rs.getTimestamp("accessed_at").toInstant(),
                rs.getObject("student_id", UUID.class), rs.getString("period")));
        List<UUID> ids = new ArrayList<>();
        audits.forEach(audit -> { ids.add(audit.administratorId()); ids.add(audit.studentId()); });
        Map<UUID, AuthAuthorizationClient.UserSummary> people = summaries(ids);
        List<Map<String, Object>> result = audits.stream().map(audit -> linked("id", audit.id(), "bulletinId", audit.bulletinId(),
                "etudiantNom", name(people.get(audit.studentId())), "periode", audit.period(),
                "superadminIdentifiant", Objects.toString(people.get(audit.administratorId()) == null ? null : people.get(audit.administratorId()).identifiant(), "admin"),
                "accessedAt", audit.accessedAt().toString())).toList();
        return linked("audits", result);
    }

    private String encryptText(String plaintext) {
        byte[] data = plaintext.getBytes(StandardCharsets.UTF_8);
        byte[] encrypted = encryptBytes(data);
        return Base64.getEncoder().encodeToString(encrypted);
    }

    private String decryptText(String value) {
        try { return new String(decryptBytes(Base64.getDecoder().decode(value)), StandardCharsets.UTF_8); }
        catch (IllegalArgumentException exception) { throw new IllegalStateException("Le bulletin chiffré est corrompu.", exception); }
    }

    private byte[] encryptBytes(byte[] plaintext) {
        try {
            byte[] nonce = new byte[GCM_NONCE_SIZE];
            secureRandom.nextBytes(nonce);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key(), new GCMParameterSpec(128, nonce));
            byte[] encrypted = cipher.doFinal(plaintext);
            return ByteBuffer.allocate(nonce.length + encrypted.length).put(nonce).put(encrypted).array();
        } catch (Exception exception) {
            throw new IllegalStateException("Le chiffrement du bulletin a échoué.", exception);
        }
    }

    private byte[] decryptBytes(byte[] encrypted) {
        try {
            if (encrypted.length <= GCM_NONCE_SIZE) throw new IllegalArgumentException("payload too short");
            byte[] nonce = java.util.Arrays.copyOfRange(encrypted, 0, GCM_NONCE_SIZE);
            byte[] ciphertext = java.util.Arrays.copyOfRange(encrypted, GCM_NONCE_SIZE, encrypted.length);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, nonce));
            return cipher.doFinal(ciphertext);
        } catch (Exception exception) {
            throw new IllegalStateException("Le déchiffrement du bulletin a échoué.", exception);
        }
    }

    private SecretKeySpec key() {
        try {
            byte[] bytes = Base64.getDecoder().decode(encryptionKey);
            if (bytes.length != 32) throw new IllegalArgumentException("expected a 32-byte key");
            return new SecretKeySpec(bytes, "AES");
        } catch (RuntimeException exception) {
            throw new IllegalStateException("BULLETIN_ENCRYPTION_KEY doit être une clé Base64 de 32 octets.", exception);
        }
    }

    private List<BulletinRow> rows(String sql, Object... args) {
        return jdbc.query(sql, this::bulletinRow, args);
    }

    private BulletinRow bulletinRow(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new BulletinRow(rs.getString("id"), rs.getObject("student_id", UUID.class), rs.getString("period"),
                rs.getString("encrypted_payload"), rs.getString("fingerprint"), rs.getBytes("encrypted_attachment") != null,
                rs.getString("attachment_name"), rs.getBoolean("profile_summary_consent"), rs.getTimestamp("created_at").toInstant());
    }

    private Map<String, Object> summary(BulletinRow bulletin, Map<UUID, AuthAuthorizationClient.UserSummary> people) {
        AuthAuthorizationClient.UserSummary user = people.get(bulletin.studentId());
        StudentProfile profile = profiles.findById(bulletin.studentId()).orElse(null);
        String className = profile == null ? "Non rattachée" : schoolClasses.findById(profile.getClassId()).map(SchoolClass::getNom).orElse("Non rattachée");
        return linked("id", bulletin.id(), "etudiantId", bulletin.studentId().toString(), "etudiantNom", name(user),
                "etudiantIdentifiant", user == null || user.identifiant() == null ? "etudiant" : user.identifiant(),
                "classeNom", className, "periode", bulletin.period(), "fingerprint", bulletin.fingerprint(),
                "hasAttachment", bulletin.hasAttachment(), "attachmentName", bulletin.attachmentName(),
                "createdAt", bulletin.createdAt().toString());
    }

    private ProfileLearningResponse.BulletinSummary profileBulletin(BulletinRow bulletin) {
        try {
            JsonNode payload = objectMapper.readTree(decryptText(bulletin.encryptedPayload()));
            JsonNode average = payload.path("moyenneGenerale");
            JsonNode rawSubjects = payload.path("matieresNotes");
            if (!average.isNumber() || !Double.isFinite(average.asDouble()) || average.asDouble() < 0 || average.asDouble() > 20 || !rawSubjects.isTextual()) {
                throw new IllegalStateException("Le bulletin " + bulletin.id() + " contient des données de notes invalides.");
            }
            return new ProfileLearningResponse.BulletinSummary(bulletin.id(), bulletin.period(), average.asDouble(),
                    bulletin.createdAt(), parseSubjects(rawSubjects.asText()));
        } catch (IOException exception) {
            throw new IllegalStateException("Le bulletin " + bulletin.id() + " contient des données de notes illisibles.", exception);
        }
    }

    private static List<ProfileLearningResponse.SubjectScore> parseSubjects(String raw) {
        List<ProfileLearningResponse.SubjectScore> subjects = new ArrayList<>();
        for (String line : raw.split("\\r?\\n")) {
            Matcher matcher = SUBJECT_LINE.matcher(line);
            if (!matcher.matches()) continue;
            double score;
            try { score = Double.parseDouble(matcher.group(2).replace(',', '.')); }
            catch (NumberFormatException exception) { continue; }
            if (Double.isFinite(score) && score >= 0 && score <= 20) {
                subjects.add(new ProfileLearningResponse.SubjectScore(matcher.group(1).trim(), score));
            }
        }
        return List.copyOf(subjects);
    }

    private Map<UUID, AuthAuthorizationClient.UserSummary> summaries(List<UUID> ids) {
        Map<UUID, AuthAuthorizationClient.UserSummary> people = new HashMap<>();
        List<UUID> unique = ids.stream().filter(Objects::nonNull).distinct().toList();
        for (int start = 0; start < unique.size(); start += 100) {
            authorization.userSummaries(unique.subList(start, Math.min(start + 100, unique.size())))
                    .forEach(user -> people.put(user.userId(), user));
        }
        return people;
    }

    private static String name(AuthAuthorizationClient.UserSummary user) {
        return user == null || user.nomComplet() == null ? "Étudiant" : user.nomComplet();
    }

    private static void validateAttachment(String name, byte[] content) {
        String lowerName = name.toLowerCase(java.util.Locale.ROOT);
        boolean pdf = lowerName.endsWith(".pdf") && content.length >= 5
                && new String(content, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-");
        boolean text = lowerName.endsWith(".txt") || lowerName.endsWith(".csv");
        if (!pdf && !text) throw badRequest("Pièce jointe invalide (PDF ou document texte requis).");
    }

    private static String safeAttachmentName(String name) {
        if (name == null) throw badRequest("Nom de pièce jointe requis.");
        String safe = name.replace('\\', '/');
        safe = safe.substring(safe.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (safe.isBlank() || safe.length() > 255) throw badRequest("Nom de pièce jointe invalide.");
        return safe;
    }

    private static String sha256(byte[] input) {
        try { return java.util.HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(input)); }
        catch (Exception exception) { throw new IllegalStateException("Impossible de calculer l’empreinte du bulletin.", exception); }
    }

    private static String text(Map<String, Object> request, String key) {
        Object value = request.get(key);
        return value == null ? null : value.toString().trim();
    }

    private static String requiredText(String value, int min, int max, String message) {
        if (value == null || value.trim().length() < min || value.trim().length() > max) throw badRequest(message);
        return value.trim();
    }

    private static String optionalText(Object raw, int max) {
        if (raw == null) return null;
        String value = raw.toString().trim();
        if (value.length() > max) throw badRequest("Appréciation trop longue.");
        return value;
    }

    private static boolean bool(Object value, boolean defaultValue) {
        if (value == null) return defaultValue;
        if (value instanceof Boolean result) return result;
        if ("true".equalsIgnoreCase(value.toString())) return true;
        if ("false".equalsIgnoreCase(value.toString())) return false;
        throw badRequest("Valeur booléenne invalide.");
    }

    private static double decimal(Object value) {
        try { return Double.parseDouble(Objects.toString(value, "")); }
        catch (NumberFormatException exception) { return Double.NaN; }
    }

    private static UUID userId(Jwt identity) {
        try { return UUID.fromString(identity.getSubject()); }
        catch (RuntimeException exception) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide."); }
    }

    private static Map<String, Object> linked(Object... values) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (int index = 0; index < values.length; index += 2) result.put((String) values[index], values[index + 1]);
        return result;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private record BulletinRow(String id, UUID studentId, String period, String encryptedPayload, String fingerprint,
            boolean hasAttachment, String attachmentName, boolean profileSummaryConsent, Instant createdAt) { }
    private record AuditRow(String id, String bulletinId, UUID administratorId, Instant accessedAt, UUID studentId, String period) { }
}