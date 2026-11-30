package com.teachme.education.dto;

import com.teachme.education.domain.CourseAsset;

import java.time.Instant;

public record CourseAssetResponse(
        String id,
        String fileName,
        String mimeType,
        long sizeBytes,
        String url,
        String path,
        Instant uploadedAt
) {
    public static CourseAssetResponse from(CourseAsset asset) {
        String url = asset.getStorageKey() == null && asset.getSourceUrl() != null
                ? asset.getSourceUrl() : "/api/courses/public-media/" + asset.getId();
        return new CourseAssetResponse(
                asset.getId().toString(), asset.getFileName(), asset.getMimeType(), asset.getSizeBytes(),
                url, url, asset.getUploadedAt()
        );
    }
}