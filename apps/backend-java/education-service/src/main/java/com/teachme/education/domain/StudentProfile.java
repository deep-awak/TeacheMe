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

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "student_profiles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudentProfile {
    @Id
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "full_name", nullable = false, length = 80)
    private String fullName;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(nullable = false, length = 280)
    private String bio;

    @Column(name = "avatar_id", nullable = false)
    private int avatarId;

    @Column(name = "guardian_consent_at")
    private Instant guardianConsentAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static StudentProfile register(UUID userId, String fullName, String classId, Instant consentAt) {
        StudentProfile profile = new StudentProfile();
        profile.userId = userId;
        profile.fullName = fullName;
        profile.classId = classId;
        profile.bio = "";
        profile.avatarId = Math.floorMod(userId.hashCode(), 24);
        profile.guardianConsentAt = consentAt;
        profile.createdAt = Instant.now();
        profile.updatedAt = profile.createdAt;
        return profile;
    }

    public void update(String fullName, String classId, String bio, Integer avatarId) {
        this.fullName = fullName;
        this.classId = classId;
        this.bio = bio == null ? this.bio : bio;
        this.avatarId = avatarId == null ? this.avatarId : avatarId;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}