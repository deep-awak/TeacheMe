package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "learning_progress")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LearningProgress {
    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "program_id", nullable = false, length = 120)
    private String programId;

    @Column(nullable = false)
    private int xp;

    @Column(name = "weekly_xp", nullable = false)
    private int weeklyXp;

    @Column(name = "weekly_period", nullable = false, length = 10)
    private String weeklyPeriod;

    @Column(nullable = false, length = 16)
    private String league;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<LearningChapterProgress> chapters = new ArrayList<>();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private long version;

    public static LearningProgress start(UUID userId, OfficialProgram program) {
        LearningProgress progress = new LearningProgress();
        progress.id = UUID.randomUUID();
        progress.userId = userId;
        progress.programId = program.getId();
        progress.league = "BRONZE";
        progress.weeklyPeriod = "";
        List<OfficialProgramSection> sections = program.getPlan().sections();
        progress.chapters = new ArrayList<>();
        for (int index = 0; index < sections.size(); index++) {
            progress.chapters.add(new LearningChapterProgress(
                    sections.get(index).id(), index == 0 ? "DISPONIBLE" : "VERROUILLE",
                    false, false, 0, 0, "", null
            ));
        }
        progress.updatedAt = Instant.now();
        return progress;
    }

    public void replaceChapter(int index, LearningChapterProgress chapter) {
        List<LearningChapterProgress> updated = new ArrayList<>(chapters);
        updated.set(index, chapter);
        chapters = updated;
        updatedAt = Instant.now();
    }

    public void addXp(int amount, String period) {
        if (!period.equals(weeklyPeriod)) {
            weeklyXp = 0;
            weeklyPeriod = period;
        }
        xp += amount;
        weeklyXp += amount;
        league = xp >= 2000 ? "PLATINE" : xp >= 1000 ? "OR" : xp >= 500 ? "ARGENT" : "BRONZE";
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