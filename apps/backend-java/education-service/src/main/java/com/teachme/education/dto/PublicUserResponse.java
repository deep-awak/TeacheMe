package com.teachme.education.dto;

import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Instant;
import java.util.UUID;

public record PublicUserResponse(
        String id,
        String identifiant,
        String emailFoyer,
        String nomComplet,
        String role,
        String statut,
        String classeId,
        String classeNom,
        String bio,
        int avatarId,
        Instant createdAt,
        boolean emailVerified,
        boolean emailVerificationRequired
) {
    public static PublicUserResponse from(Jwt identity, StudentProfile profile, SchoolClass schoolClass) {
        UUID userId = UUID.fromString(identity.getSubject());
        String email = identity.getClaimAsString("email");
        String fullName = profile == null ? identity.getClaimAsString("name") : profile.getFullName();
        Instant createdAt = Instant.parse(identity.getClaimAsString("created_at"));
        return new PublicUserResponse(
                userId.toString(),
                identity.getClaimAsString("identifiant"),
                email,
                fullName,
                identity.getClaimAsString("role"),
                identity.getClaimAsString("status"),
                profile == null ? null : profile.getClassId(),
                schoolClass == null ? null : schoolClass.getNom(),
                profile == null ? "" : profile.getBio(),
                profile == null ? Math.floorMod(userId.hashCode(), 24) : profile.getAvatarId(),
                createdAt,
                Boolean.TRUE.equals(identity.getClaim("email_verified")),
                false
        );
    }
}