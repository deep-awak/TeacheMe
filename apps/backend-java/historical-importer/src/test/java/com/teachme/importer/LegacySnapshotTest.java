package com.teachme.importer;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class LegacySnapshotTest {
    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void legacyUserIdentifiersAreMappedDeterministically() throws Exception {
        LegacySnapshot snapshot = snapshot("0123456789abcdef0123456789abcdef", "fedcba9876543210fedcba9876543210", Path.of("."));
        UUID expected = UUID.fromString("60cdd9a5-35a1-4633-b101-a57a9614ba3e");

        assertEquals(expected, snapshot.userUuid("usr-60cdd9a5-35a1-4633-b101-a57a9614ba3e"));
        assertEquals(snapshot.userUuid("old-user-42"), snapshot.userUuid("old-user-42"));
        assertNotEquals(snapshot.userUuid("old-user-42"), snapshot.userUuid("old-user-43"));
    }

    @Test
    void legacyBulletinsAreDecryptedThenReencryptedWithTheTargetKey() throws Exception {
        byte[] oldKey = "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8);
        byte[] newKey = "fedcba9876543210fedcba9876543210".getBytes(StandardCharsets.UTF_8);
        String oldPayload = encryptLegacy(oldKey, "{\"etablissement\":\"École historique\"}");
        LegacySnapshot snapshot = snapshot("0123456789abcdef0123456789abcdef", "fedcba9876543210fedcba9876543210", Path.of("."));

        LegacySnapshot.EncryptedBulletin migrated = snapshot.encryptBulletin(oldPayload);

        assertEquals(legacyFingerprint(oldPayload), migrated.fingerprint());
        assertEquals("{\"etablissement\":\"École historique\"}", decryptCurrent(newKey, migrated.payload()));
    }

    @Test
    void localFileLookupCannotEscapeTheUploadsDirectory(@TempDir Path uploads) throws Exception {
        String outsideName = "outside-" + UUID.randomUUID() + ".txt";
        Path outside = uploads.getParent().resolve(outsideName);
        Files.writeString(outside, "outside");
        Files.writeString(uploads.resolve("inside.txt"), "inside");
        LegacySnapshot snapshot = snapshot("0123456789abcdef0123456789abcdef", "fedcba9876543210fedcba9876543210", uploads);

        try {
            assertNull(snapshot.localFile("../" + outsideName));
            assertArrayEquals("inside".getBytes(StandardCharsets.UTF_8), snapshot.localFile("inside.txt"));
        } finally {
            Files.deleteIfExists(outside);
        }
    }

    @Test
    void rejectsLegacyBulletinsThatCannotBeDecrypted() throws Exception {
        LegacySnapshot snapshot = snapshot("0123456789abcdef0123456789abcdef", "fedcba9876543210fedcba9876543210", Path.of("."));
        assertThrows(IllegalArgumentException.class, () -> snapshot.encryptBulletin("invalid"));
    }

    private static LegacySnapshot snapshot(String oldKey, String newKey, Path uploads) throws Exception {
        return new LegacySnapshot(JSON.readTree("{\"users\":[],\"bulletins\":[]}"), uploads, uploads.resolve("target"),
                Base64.getEncoder().encodeToString(newKey.getBytes(StandardCharsets.UTF_8)),
                Base64.getEncoder().encodeToString(oldKey.getBytes(StandardCharsets.UTF_8)));
    }

    private static String encryptLegacy(byte[] key, String plaintext) throws Exception {
        byte[] nonce = new byte[12];
        java.util.Arrays.fill(nonce, (byte) 7);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
        byte[] combined = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
        byte[] ciphertext = java.util.Arrays.copyOfRange(combined, 0, combined.length - 16);
        byte[] tag = java.util.Arrays.copyOfRange(combined, combined.length - 16, combined.length);
        return "v1." + Base64.getEncoder().encodeToString(nonce) + "." + Base64.getEncoder().encodeToString(tag)
                + "." + Base64.getEncoder().encodeToString(ciphertext);
    }

    private static String decryptCurrent(byte[] key, String payload) throws Exception {
        byte[] combined = Base64.getDecoder().decode(payload);
        byte[] nonce = java.util.Arrays.copyOfRange(combined, 0, 12);
        byte[] ciphertext = java.util.Arrays.copyOfRange(combined, 12, combined.length);
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"), new GCMParameterSpec(128, nonce));
        return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
    }

    private static String legacyFingerprint(String payload) throws Exception {
        return java.util.HexFormat.of().withUpperCase().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(payload.getBytes(StandardCharsets.UTF_8))).substring(0, 12);
    }
}