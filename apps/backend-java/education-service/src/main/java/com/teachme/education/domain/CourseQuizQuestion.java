package com.teachme.education.domain;

import java.util.List;

public record CourseQuizQuestion(String question, List<String> options, int correctIndex) {
    public CourseQuizQuestion {
        options = options == null ? List.of() : List.copyOf(options);
    }
}