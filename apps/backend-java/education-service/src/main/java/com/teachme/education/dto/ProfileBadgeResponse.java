package com.teachme.education.dto;

import com.teachme.education.domain.ProfileBadge;

import java.time.Instant;

public record ProfileBadgeResponse(
        String id,
        String code,
        String title,
        String description,
        String category,
        Instant earnedAt
) {
    public static ProfileBadgeResponse from(ProfileBadge badge) {
        return new ProfileBadgeResponse(
                badge.getId(), badge.getCode(), badge.getTitle(), badge.getDescription(),
                badge.getCategory(), badge.getEarnedAt()
        );
    }
}