package com.teachme.education.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

@Component
public class EducationFileStorage {
    public static final long MAX_COURSE_MEDIA_BYTES = 50L * 1024 * 1024;
    public static final long MAX_OFFICIAL_PROGRAM_BYTES = 50L * 1024 * 1024;

    private final Path root;

    public EducationFileStorage(@Value("${teachme.storage.root:./data}") String root) {
        this.root = Path.of(root).toAbsolutePath().normalize();
    }

    public String store(String folder, UUID id, String extension, byte[] bytes) {
        try {
            Path directory = root.resolve(folder).normalize();
            if (!directory.startsWith(root)) {
                throw new IllegalArgumentException("Invalid storage folder.");
            }
            Files.createDirectories(directory);
            Path target = directory.resolve(id + extension).normalize();
            if (!target.startsWith(root)) {
                throw new IllegalArgumentException("Invalid storage path.");
            }
            Files.write(target, bytes);
            return root.relativize(target).toString().replace('\\', '/');
        } catch (IOException exception) {
            throw new IllegalStateException("Le stockage de fichiers Education est indisponible.", exception);
        }
    }

    public byte[] read(String storageKey) {
        Path target = resolve(storageKey);
        try {
            return Files.readAllBytes(target);
        } catch (IOException exception) {
            throw new IllegalStateException("Le fichier demandé est indisponible.", exception);
        }
    }

    public void delete(String storageKey) {
        try {
            Files.deleteIfExists(resolve(storageKey));
        } catch (IOException exception) {
            throw new IllegalStateException("Le fichier temporaire n’a pas pu être supprimé.", exception);
        }
    }

    private Path resolve(String storageKey) {
        Path target = root.resolve(storageKey).normalize();
        if (!target.startsWith(root) || target.equals(root)) {
            throw new IllegalArgumentException("Invalid storage key.");
        }
        return target;
    }

    public static DetectedMedia detectMedia(byte[] bytes) {
        if (bytes.length >= 5 && new String(bytes, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF")) {
            return new DetectedMedia("application/pdf", ".pdf", "pdf");
        }
        if (startsWith(bytes, new byte[]{(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10})) {
            return new DetectedMedia("image/png", ".png", "images");
        }
        if (startsWith(bytes, new byte[]{(byte) 0xff, (byte) 0xd8, (byte) 0xff})) {
            return new DetectedMedia("image/jpeg", ".jpg", "images");
        }
        if (bytes.length >= 12 && new String(bytes, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")
                && new String(bytes, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP")) {
            return new DetectedMedia("image/webp", ".webp", "images");
        }
        if (bytes.length >= 8 && new String(bytes, 4, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("ftyp")) {
            return new DetectedMedia("video/mp4", ".mp4", "videos");
        }
        if (startsWith(bytes, new byte[]{0x1a, 0x45, (byte) 0xdf, (byte) 0xa3})) {
            return new DetectedMedia("video/webm", ".webm", "videos");
        }
        return null;
    }

    private static boolean startsWith(byte[] value, byte[] prefix) {
        if (value.length < prefix.length) {
            return false;
        }
        for (int index = 0; index < prefix.length; index++) {
            if (value[index] != prefix[index]) {
                return false;
            }
        }
        return true;
    }

    public record DetectedMedia(String mimeType, String extension, String folder) {
    }
}