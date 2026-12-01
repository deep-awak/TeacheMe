package com.teachme.sessions.repository;

import com.teachme.sessions.domain.SessionFeedback;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

public interface SessionFeedbackRepository extends JpaRepository<SessionFeedback, String> {
    List<SessionFeedback> findAllBySessionIdOrderByCreatedAtDesc(String sessionId);

    List<SessionFeedback> findAllBySessionIdInOrderByCreatedAtDesc(Collection<String> sessionIds);

    boolean existsBySessionIdAndAuthorId(String sessionId, UUID authorId);
}