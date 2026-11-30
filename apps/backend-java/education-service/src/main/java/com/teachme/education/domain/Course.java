package com.teachme.education.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "courses")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Course {
    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 120)
    private String titre;

    @Column(nullable = false, length = 80)
    private String matiere;

    @Column(name = "class_id", nullable = false, length = 64)
    private String classId;

    @Column(name = "school_year", nullable = false, length = 20)
    private String schoolYear;

    @Column(name = "resource_type", nullable = false, length = 24)
    private String resourceType;

    @Column(length = 120)
    private String chapitre;

    @Column(nullable = false, length = 4000)
    private String description;

    @Column(name = "author_user_id", nullable = false)
    private UUID authorUserId;

    @Column(name = "author_name", nullable = false, length = 80)
    private String authorName;

    @Column(name = "is_public", nullable = false)
    private boolean isPublic;

    @Column(name = "video_id", length = 64)
    private String videoId;

    @Column(name = "video_credit", length = 200)
    private String videoCredit;

    @Column(length = 120)
    private String illustration;

    @Column(name = "video_title", length = 200)
    private String videoTitle;

    @Column(name = "video_duration", length = 40)
    private String videoDuration;

    @Column(name = "official_program_id", length = 120)
    private String officialProgramId;

    @Column(name = "official_program_section_id", length = 120)
    private String officialProgramSectionId;

    @Column(name = "youtube_search_url", length = 1000)
    private String youtubeSearchUrl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private java.util.List<CourseQuizQuestion> quiz = java.util.List.of();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static Course create(
            String titre,
            String matiere,
            String classId,
            String schoolYear,
            String resourceType,
            String chapitre,
            String description,
            UUID authorUserId,
            String authorName,
            boolean isPublic,
            String videoId,
            String videoCredit,
            String illustration
    ) {
        Course course = new Course();
        course.id = "crs-" + UUID.randomUUID();
        course.titre = titre;
        course.matiere = matiere;
        course.classId = classId;
        course.schoolYear = schoolYear;
        course.resourceType = resourceType;
        course.chapitre = chapitre;
        course.description = description;
        course.authorUserId = authorUserId;
        course.authorName = authorName;
        course.isPublic = isPublic;
        course.videoId = videoId;
        course.videoCredit = videoCredit;
        course.illustration = illustration;
        course.createdAt = Instant.now();
        return course;
    }

    public void attachOfficialSection(
            String programId,
            String sectionId,
            java.util.List<CourseQuizQuestion> questions,
            String matchedVideoId,
            String youtubeUrl,
            String matchedVideoTitle,
            String matchedVideoCredit,
            String matchedVideoDuration
    ) {
        officialProgramId = programId;
        officialProgramSectionId = sectionId;
        quiz = questions == null ? java.util.List.of() : java.util.List.copyOf(questions);
        videoTitle = matchedVideoTitle;
        videoCredit = matchedVideoCredit;
        videoDuration = matchedVideoDuration;
        videoId = matchedVideoId;
        youtubeSearchUrl = youtubeUrl;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}