package com.teachme.education.repository;

import com.teachme.education.domain.OfficialProgramChunk;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OfficialProgramChunkRepository extends JpaRepository<OfficialProgramChunk, String> {
    List<OfficialProgramChunk> findAllByProgramId(String programId);

    List<OfficialProgramChunk> findAllByClassId(String classId);

    void deleteAllByProgramId(String programId);
}