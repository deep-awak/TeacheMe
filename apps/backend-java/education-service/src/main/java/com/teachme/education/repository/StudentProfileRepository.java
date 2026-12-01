package com.teachme.education.repository;

import com.teachme.education.domain.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, UUID> {
    List<StudentProfile> findAllByClassId(String classId);

    List<StudentProfile> findAllByUserIdIn(List<UUID> userIds);
}