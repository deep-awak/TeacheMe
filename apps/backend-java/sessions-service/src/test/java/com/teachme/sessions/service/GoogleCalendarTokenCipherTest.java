package com.teachme.sessions.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GoogleCalendarTokenCipherTest {
    private static final String KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    @Test
    void encryptsRefreshTokensWithRandomizedAuthenticatedCiphertext() {
        GoogleCalendarTokenCipher cipher = new GoogleCalendarTokenCipher(KEY);

        String first = cipher.encrypt("sensitive-refresh-token");
        String second = cipher.encrypt("sensitive-refresh-token");

        assertEquals("sensitive-refresh-token", cipher.decrypt(first));
        assertNotEquals(first, second);
        assertThrows(IllegalStateException.class, () -> cipher.decrypt(first.substring(0, first.length() - 4) + "AAAA"));
    }

    @Test
    void rejectsEncryptionKeysWithAnInvalidLength() {
        assertThrows(IllegalStateException.class, () -> new GoogleCalendarTokenCipher("c2hvcnQ="));
    }
}