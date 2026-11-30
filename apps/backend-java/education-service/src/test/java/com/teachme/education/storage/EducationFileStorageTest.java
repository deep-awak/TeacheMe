package com.teachme.education.storage;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class EducationFileStorageTest {
    @Test
    void detectsMediaFromItsMagicBytesInsteadOfItsFileName() {
        var pdf = EducationFileStorage.detectMedia("%PDF-1.7".getBytes(java.nio.charset.StandardCharsets.US_ASCII));

        assertEquals("application/pdf", pdf.mimeType());
        assertEquals(".pdf", pdf.extension());
        assertNull(EducationFileStorage.detectMedia("<script>alert(1)</script>".getBytes(java.nio.charset.StandardCharsets.UTF_8)));
    }

    @Test
    void detectsWebpAndWebmSignatures() {
        byte[] webp = new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'};
        byte[] webm = new byte[]{0x1a, 0x45, (byte) 0xdf, (byte) 0xa3};

        assertEquals("image/webp", EducationFileStorage.detectMedia(webp).mimeType());
        assertEquals("video/webm", EducationFileStorage.detectMedia(webm).mimeType());
    }
}