package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "course_assets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CourseAsset {
    @Id
    private UUID id;

    @Column(name = "course_id", nullable = false, length = 64)
    private String courseId;

    @Column(name = "file_name", nullable = false, length = 180)
    private String fileName;

    @Column(name = "mime_type", nullable = false, length = 80)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "storage_key", unique = true, length = 255)
    private String storageKey;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private Instant uploadedAt;

    public static CourseAsset create(
            UUID id,
            String courseId,
            String fileName,
            String mimeType,
            long sizeBytes,
            String storageKey
    ) {
        return create(id, courseId, fileName, mimeType, sizeBytes, storageKey, null);
    }

    public static CourseAsset create(
            UUID id,
            String courseId,
            String fileName,
            String mimeType,
            long sizeBytes,
            String storageKey,
            String sourceUrl
    ) {
        CourseAsset asset = new CourseAsset();
        asset.id = id;
        asset.courseId = courseId;
        asset.fileName = fileName;
        asset.mimeType = mimeType;
        asset.sizeBytes = sizeBytes;
        asset.storageKey = storageKey;
        asset.sourceUrl = sourceUrl;
        asset.uploadedAt = Instant.now();
        return asset;
    }

    @PrePersist
    void onCreate() {
        if (uploadedAt == null) {
            uploadedAt = Instant.now();
        }
    }
}