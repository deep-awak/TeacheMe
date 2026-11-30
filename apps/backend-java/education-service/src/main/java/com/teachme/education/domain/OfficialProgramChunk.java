package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "official_program_chunks")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OfficialProgramChunk {
    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "program_id", nullable = false, length = 120)
    private String programId;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(name = "class_name", nullable = false, length = 80)
    private String className;

    @Column(nullable = false, length = 40)
    private String level;

    @Column(length = 100)
    private String subject;

    @Column(nullable = false, columnDefinition = "text")
    private String content;

    public static OfficialProgramChunk create(
            String id,
            String programId,
            SchoolClass schoolClass,
            String subject,
            String content
    ) {
        OfficialProgramChunk chunk = new OfficialProgramChunk();
        chunk.id = id;
        chunk.programId = programId;
        chunk.classId = schoolClass.getId();
        chunk.className = schoolClass.getNom();
        chunk.level = schoolClass.getNiveau();
        chunk.subject = subject;
        chunk.content = content;
        return chunk;
    }
}