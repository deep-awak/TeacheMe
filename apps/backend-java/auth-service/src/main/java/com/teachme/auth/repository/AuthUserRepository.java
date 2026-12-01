package com.teachme.auth.repository;

import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;
import java.util.List;

public interface AuthUserRepository extends JpaRepository<AuthUser, UUID> {
    Optional<AuthUser> findByGoogleSubject(String googleSubject);

    Optional<AuthUser> findByEmailIgnoreCase(String email);

    Optional<AuthUser> findByIdentifiant(String identifiant);

    boolean existsByRole(UserRole role);

    List<AuthUser> findAllByIdentifiantIn(List<String> identifiants);
}