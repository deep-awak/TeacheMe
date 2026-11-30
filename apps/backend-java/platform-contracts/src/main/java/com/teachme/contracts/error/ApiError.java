package com.teachme.contracts.error;

import java.time.Instant;
import java.util.List;

public record ApiError(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path,
        List<FieldViolation> details
) {
    public ApiError {
        details = details == null ? List.of() : List.copyOf(details);
    }

    public record FieldViolation(String field, String message) {
    }
}