package com.teachme.auth.dto;

import com.teachme.auth.domain.AuthUser;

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
    public static PublicUserResponse from(AuthUser user) {
        return new PublicUserResponse(
                user.getId().toString(),
                user.getIdentifiant(),
                user.getEmail(),
                user.getFullName(),
                user.getRole().name(),
                user.getAccountStatus().name(),
                null,
                null,
                "",
                avatarId(user.getId()),
                user.getCreatedAt(),
                user.isEmailVerified(),
                false
        );
    }

    private static int avatarId(UUID userId) {
        return Math.floorMod(userId.hashCode(), 24);
    }
}