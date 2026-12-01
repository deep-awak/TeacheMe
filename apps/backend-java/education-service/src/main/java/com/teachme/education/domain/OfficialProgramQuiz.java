package com.teachme.education.domain;

import java.util.List;

public record OfficialProgramQuiz(String question, List<String> options, int correctIndex) {
    public OfficialProgramQuiz {
        options = options == null ? List.of() : List.copyOf(options);
    }
}