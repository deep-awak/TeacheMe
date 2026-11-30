package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "official_programs")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OfficialProgram {
    @Id
    @Column(length = 120)
    private String id;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(name = "class_name", nullable = false, length = 80)
    private String className;

    @Column(nullable = false, length = 40)
    private String level;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    @Column(name = "storage_key", length = 255)
    private String storageKey;

    @Column(name = "download_name", nullable = false, length = 180)
    private String downloadName;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(nullable = false, length = 24)
    private String status;

    @Column(name = "extracted_text_length", nullable = false)
    private int extractedTextLength;

    @Column(name = "chunk_count", nullable = false)
    private int chunkCount;

    @Column(columnDefinition = "text")
    private String error;

    @Column(name = "publication_status", nullable = false, length = 24)
    private String publicationStatus;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private OfficialProgramPlan plan;

    @Column(name = "published_at")
    private Instant publishedAt;

    public static OfficialProgram pending(String id, SchoolClass schoolClass, String sourceUrl, String downloadName, String error) {
        OfficialProgram program = new OfficialProgram();
        program.id = id;
        program.classId = schoolClass.getId();
        program.className = schoolClass.getNom();
        program.level = schoolClass.getNiveau();
        program.sourceUrl = sourceUrl;
        program.downloadName = downloadName;
        program.status = "EN_ATTENTE";
        program.error = error;
        program.publicationStatus = "NON_ANALYSE";
        program.updatedAt = Instant.now();
        return program;
    }

    public void index(String key, String name, String origin, int textLength, int chunks) {
        storageKey = key;
        downloadName = name;
        sourceUrl = origin;
        status = "INDEXE";
        extractedTextLength = textLength;
        chunkCount = chunks;
        error = null;
        updatedAt = Instant.now();
    }

    public void markError(String message) {
        status = "EN_ATTENTE";
        error = message;
        updatedAt = Instant.now();
    }

    public void analyze(OfficialProgramPlan analyzedPlan) {
        plan = analyzedPlan;
        publicationStatus = "BROUILLON";
        publishedAt = null;
        updatedAt = Instant.now();
    }

    public void validateForPublication() {
        if (plan == null) {
            throw new IllegalStateException("Le programme doit être analysé avant validation.");
        }
        publicationStatus = "VALIDEE";
        updatedAt = Instant.now();
    }

    public void publish() {
        if (plan == null || !"VALIDEE".equals(publicationStatus)) {
            throw new IllegalStateException("Le programme doit être validé avant publication.");
        }
        publicationStatus = "PUBLIEE";
        publishedAt = Instant.now();
        updatedAt = publishedAt;
    }

    public void revokeForRefresh() {
        if (plan == null) {
            throw new IllegalStateException("Le programme doit être analysé avant republication.");
        }
        publicationStatus = "VALIDEE";
        updatedAt = Instant.now();
    }

    @PrePersist
    @PreUpdate
    void updateTimestamp() {
        if (updatedAt == null) {
            updatedAt = Instant.now();
        }
    }
}