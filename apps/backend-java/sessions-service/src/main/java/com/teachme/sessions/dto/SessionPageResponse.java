package com.teachme.sessions.dto;

import java.util.List;

public record SessionPageResponse(List<SessionResponse> items, String nextCursor, boolean hasMore, int totalCount) {
}