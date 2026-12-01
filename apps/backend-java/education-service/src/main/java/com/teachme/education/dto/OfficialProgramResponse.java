package com.teachme.education.dto;

import com.teachme.education.domain.OfficialProgram;
import com.teachme.education.domain.OfficialProgramPlan;

import java.time.Instant;

public record OfficialProgramResponse(
        String id,
        String classeId,
        String classeNom,
        String niveau,
        String sourceUrl,
        String storagePath,
        String downloadName,
        Instant updatedAt,
        String status,
        int extractedTextLength,
        int chunkCount,
        String error,
        String publicationStatus,
        OfficialProgramPlan plan,
        Instant publishedAt
) {
    public static OfficialProgramResponse from(OfficialProgram program) {
        return new OfficialProgramResponse(
                program.getId(), program.getClassId(), program.getClassName(), program.getLevel(),
                program.getSourceUrl(), program.getStorageKey() == null ? "" : program.getStorageKey(), program.getDownloadName(),
                program.getUpdatedAt(), program.getStatus(), program.getExtractedTextLength(),
                program.getChunkCount(), program.getError(), program.getPublicationStatus(),
                program.getPlan(), program.getPublishedAt()
        );
    }
}