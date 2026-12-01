package com.teachme.education.dto;

import com.teachme.education.domain.Course;
import com.teachme.education.domain.SchoolClass;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

public record CourseResponse(
        String id,
        String titre,
        String matiere,
        String classeId,
        String classeNom,
        String anneeScolaire,
        String typeRessource,
        String chapitre,
        String description,
        String auteurNom,
        java.time.Instant createdAt,
        boolean isPublic,
        String videoId,
        String videoCredit,
        String videoTitle,
        String videoDuration,
        String illustration,
        List<CourseAssetResponse> assets,
        String officialProgramId,
        String officialProgramSectionId,
        List<com.teachme.education.domain.CourseQuizQuestion> quiz,
        String youtubeSearchUrl
) {
    public static CourseResponse from(Course course, SchoolClass schoolClass, boolean publicView) {
        return from(course, schoolClass, publicView, List.of());
    }

    public static CourseResponse from(
            Course course,
            SchoolClass schoolClass,
            boolean publicView,
            List<CourseAssetResponse> assets
    ) {
        String searchTerms = String.join(" ", course.getTitre(), course.getMatiere(), schoolClass.getNom());
        return new CourseResponse(
                course.getId(),
                course.getTitre(),
                course.getMatiere(),
                course.getClassId(),
                schoolClass.getNom(),
                course.getSchoolYear(),
                course.getResourceType(),
                course.getChapitre(),
                course.getDescription(),
                publicView ? "Équipe TeachMe" : course.getAuthorName(),
                course.getCreatedAt(),
                course.isPublic(),
                course.getVideoId(),
                course.getVideoCredit(),
                course.getVideoTitle(),
                course.getVideoDuration(),
                course.getIllustration(),
                assets,
                course.getOfficialProgramId(),
                course.getOfficialProgramSectionId(),
                course.getQuiz(),
                course.getYoutubeSearchUrl() == null
                        ? "https://www.youtube.com/results?search_query=" + URLEncoder.encode(searchTerms, StandardCharsets.UTF_8)
                        : course.getYoutubeSearchUrl()
        );
    }
}