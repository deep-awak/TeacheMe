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
@Table(name = "profile_badges")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ProfileBadge {
    @Id
    @Column(length = 120)
    private String id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 80)
    private String code;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 24)
    private String category;

    @Column(name = "earned_at", nullable = false, updatable = false)
    private Instant earnedAt;

    public static ProfileBadge firstOfficialChapter(UUID userId) {
        ProfileBadge badge = new ProfileBadge();
        badge.id = "badge-" + UUID.randomUUID();
        badge.userId = userId;
        badge.code = "FIRST_OFFICIAL_CHAPTER";
        badge.title = "Première étape officielle";
        badge.description = "Vous avez terminé votre premier chapitre du programme officiel.";
        badge.category = "QUIZ";
        badge.earnedAt = Instant.now();
        return badge;
    }

    @PrePersist
    void onCreate() {
        if (earnedAt == null) {
            earnedAt = Instant.now();
        }
    }
}