package com.teachme.education.repository;

import com.teachme.education.domain.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, String> {
    List<Course> findAllByOfficialProgramId(String officialProgramId);
}