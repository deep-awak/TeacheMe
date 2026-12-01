package com.teachme.sessions.repository;

import com.teachme.sessions.domain.SessionStatus;
import com.teachme.sessions.domain.StudySession;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StudySessionRepository extends JpaRepository<StudySession, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select session from StudySession session where session.id = :id")
    Optional<StudySession> findForUpdate(@Param("id") String id);

    @Query("select count(distinct session.id) from StudySession session join session.targetClassIds classId " +
            "where classId in :classIds and session.status not in :closedStatuses " +
            "and session.startsAt < :end and session.endsAt > :start")
    long countOverlaps(
            @Param("classIds") Collection<String> classIds,
            @Param("closedStatuses") Collection<SessionStatus> closedStatuses,
            @Param("start") Instant start,
            @Param("end") Instant end
    );

    List<StudySession> findAllByStatusIn(Collection<SessionStatus> statuses);

    List<StudySession> findAllByStatusInAndStartsAtLessThanEqual(Collection<SessionStatus> statuses, Instant startsAt);
}