package com.teachme.sessions.dto;

import com.teachme.sessions.domain.SessionStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SessionResponse(
        String id,
        UUID animateurId,
        String animateurNom,
        String animateurIdentifiant,
        String classeId,
        List<String> classeIds,
        String classeNom,
        List<String> classeNoms,
        String matiere,
        String theme,
        Instant dateHeure,
        Instant dateFin,
        int dureeMinutes,
        int nbPlaces,
        SessionStatus statut,
        List<UUID> inscritsIds,
        List<UUID> selectionnesIds,
        int inscritsCount,
        int selectionnesCount,
        boolean isInscrit,
        boolean isSelectionne,
        boolean participantsVisible,
        List<UUID> invitedIds,
        List<UUID> acceptedInviteIds,
        List<UUID> declinedInviteIds,
        String invitationStatus,
        List<ParticipantResponse> inscritsDetails,
        int feedbackCount,
        Double averageRating,
        Instant createdAt,
        String meetUrl
) {
    public record ParticipantResponse(UUID id, String nomComplet, String identifiant, boolean selectionne) {
    }
}