package com.teachme.education.dto;

import com.teachme.education.domain.SchoolClass;

import java.time.Instant;

public record SchoolClassResponse(String id, String nom, String niveau, Instant createdAt) {
    public static SchoolClassResponse from(SchoolClass schoolClass) {
        return new SchoolClassResponse(
                schoolClass.getId(),
                schoolClass.getNom(),
                schoolClass.getNiveau(),
                schoolClass.getCreatedAt()
        );
    }
}