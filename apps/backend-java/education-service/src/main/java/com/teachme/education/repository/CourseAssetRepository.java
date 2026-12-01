package com.teachme.education.repository;

import com.teachme.education.domain.CourseAsset;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface CourseAssetRepository extends JpaRepository<CourseAsset, UUID> {
    List<CourseAsset> findAllByCourseIdInOrderByUploadedAtAsc(Collection<String> courseIds);
}