package com.teachme.education.domain;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "school_classes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SchoolClass {
    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 50)
    private String nom;

    @Column(nullable = false, length = 40)
    private String niveau;

    @Column(name = "normalized_name", nullable = false, length = 50)
    private String normalizedName;

    @Column(name = "normalized_level", nullable = false, length = 40)
    private String normalizedLevel;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static SchoolClass create(String nom, String niveau, String normalizedName, String normalizedLevel) {
        SchoolClass schoolClass = new SchoolClass();
        schoolClass.id = "cls-" + UUID.randomUUID();
        schoolClass.nom = nom;
        schoolClass.niveau = niveau;
        schoolClass.normalizedName = normalizedName;
        schoolClass.normalizedLevel = normalizedLevel;
        schoolClass.createdAt = Instant.now();
        return schoolClass;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}