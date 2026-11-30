package com.teachme.education.domain;

import java.util.List;

public record OfficialProgramSection(
        String id,
        String matiere,
        String chapitre,
        List<String> objectifs,
        String resume,
        String illustration,
        List<OfficialProgramQuiz> pretest,
        List<OfficialProgramQuiz> quiz,
        String youtubeSearchUrl,
        String videoId,
        String videoTitle,
        String videoCredit,
        String videoDuration
) {
    public OfficialProgramSection {
        objectifs = objectifs == null ? List.of() : List.copyOf(objectifs);
        pretest = pretest == null ? List.of() : List.copyOf(pretest);
        quiz = quiz == null ? List.of() : List.copyOf(quiz);
    }
}