package com.teachme.education.dto;

import java.util.UUID;

public record LearningLeaderboardEntry(
        UUID userId,
        String nomComplet,
        String identifiant,
        int xp,
        int weeklyXp,
        String league
) {
}