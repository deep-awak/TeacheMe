package com.teachme.education.dto;

import java.util.List;

public record CoursePageResponse(
        List<CourseResponse> items,
        String nextCursor,
        boolean hasMore,
        long totalCount,
        List<String> schoolYears,
        List<String> subjects
) {
}