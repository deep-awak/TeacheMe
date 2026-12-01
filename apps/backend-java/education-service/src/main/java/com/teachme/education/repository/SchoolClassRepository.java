package com.teachme.education.repository;

import com.teachme.education.domain.SchoolClass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, String> {
    List<SchoolClass> findAllByOrderByNomAscNiveauAsc();

    boolean existsByNormalizedNameAndNormalizedLevel(String normalizedName, String normalizedLevel);
}