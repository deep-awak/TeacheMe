package com.teachme.education.domain;

import java.time.Instant;

public record LearningChapterProgress(
        String chapterId,
        String status,
        boolean pretestPassed,
        boolean quizPassed,
        int quizScore,
        int xpEarned,
        String notes,
        Instant completedAt
) {
    public LearningChapterProgress withPretest(boolean passed) {
        return new LearningChapterProgress(chapterId, passed ? "DISPONIBLE" : "VERROUILLE", passed,
                quizPassed, quizScore, xpEarned, notes, completedAt);
    }

    public LearningChapterProgress complete(int score, int earnedXp, String savedNotes, Instant completed) {
        return new LearningChapterProgress(chapterId, "TERMINE", pretestPassed, true, score,
                earnedXp, savedNotes, completedAt == null ? completed : completedAt);
    }

    public LearningChapterProgress withNotes(String savedNotes) {
        return new LearningChapterProgress(chapterId, status, pretestPassed, quizPassed,
                quizScore, xpEarned, savedNotes, completedAt);
    }

    public LearningChapterProgress unlock() {
        return new LearningChapterProgress(chapterId, "DISPONIBLE", pretestPassed, quizPassed,
                quizScore, xpEarned, notes, completedAt);
    }
}