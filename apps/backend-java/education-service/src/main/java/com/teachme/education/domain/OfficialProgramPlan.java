package com.teachme.education.domain;

import java.util.List;

public record OfficialProgramPlan(String title, String trimestre, List<OfficialProgramSection> sections) {
    public OfficialProgramPlan {
        sections = sections == null ? List.of() : List.copyOf(sections);
    }
}