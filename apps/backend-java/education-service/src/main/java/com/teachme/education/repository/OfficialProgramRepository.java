package com.teachme.education.repository;

import com.teachme.education.domain.OfficialProgram;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OfficialProgramRepository extends JpaRepository<OfficialProgram, String> {
    List<OfficialProgram> findAllByOrderByUpdatedAtDesc();

    Optional<OfficialProgram> findByClassId(String classId);

    Optional<OfficialProgram> findByClassIdAndPublicationStatus(String classId, String publicationStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from OfficialProgram p where p.id = :programId")
    Optional<OfficialProgram> findForUpdate(@Param("programId") String programId);
}