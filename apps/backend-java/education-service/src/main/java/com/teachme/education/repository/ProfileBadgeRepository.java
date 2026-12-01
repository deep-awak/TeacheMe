package com.teachme.education.repository;

import com.teachme.education.domain.ProfileBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ProfileBadgeRepository extends JpaRepository<ProfileBadge, String> {
    List<ProfileBadge> findAllByUserIdOrderByEarnedAtDesc(UUID userId);

    boolean existsByUserIdAndCode(UUID userId, String code);
}