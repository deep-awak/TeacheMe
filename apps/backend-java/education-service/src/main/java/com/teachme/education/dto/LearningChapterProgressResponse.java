package com.teachme.education.dto;

import com.teachme.education.domain.LearningChapterProgress;

import java.time.Instant;

public record LearningChapterProgressResponse(
        String chapterId,
        String status,
        boolean pretestPassed,
        boolean quizPassed,
        int quizScore,
        int xpEarned,
        String notes,
        Instant completedAt
) {
    public static LearningChapterProgressResponse from(LearningChapterProgress progress) {
        return new LearningChapterProgressResponse(
                progress.chapterId(), progress.status(), progress.pretestPassed(), progress.quizPassed(),
                progress.quizScore(), progress.xpEarned(), progress.notes(), progress.completedAt()
        );
    }
}