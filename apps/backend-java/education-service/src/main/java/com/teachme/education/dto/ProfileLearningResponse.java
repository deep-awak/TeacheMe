package com.teachme.education.dto;

import java.time.Instant;
import java.util.List;

public record ProfileLearningResponse(List<BulletinSummary> bulletins, List<ProfileBadgeResponse> badges) {
    public ProfileLearningResponse {
        bulletins = bulletins == null ? List.of() : List.copyOf(bulletins);
        badges = badges == null ? List.of() : List.copyOf(badges);
    }

    public record BulletinSummary(
            String id,
            String period,
            double average,
            Instant createdAt,
            List<SubjectScore> subjects
    ) {
        public BulletinSummary {
            subjects = subjects == null ? List.of() : List.copyOf(subjects);
        }
    }

    public record SubjectScore(String name, double score) {
    }
}