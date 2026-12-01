package com.teachme.education.dto;

import com.teachme.education.domain.LearningProgress;

import java.util.List;

public record LearningProgressResponse(
        String programId,
        List<LearningChapterProgressResponse> chapters,
        int xp,
        String league,
        int weeklyXp
) {
    public LearningProgressResponse {
        chapters = chapters == null ? List.of() : List.copyOf(chapters);
    }

    public static LearningProgressResponse from(LearningProgress progress) {
        return new LearningProgressResponse(
                progress.getProgramId(),
                progress.getChapters().stream().map(LearningChapterProgressResponse::from).toList(),
                progress.getXp(), progress.getLeague(), progress.getWeeklyXp()
        );
    }
}