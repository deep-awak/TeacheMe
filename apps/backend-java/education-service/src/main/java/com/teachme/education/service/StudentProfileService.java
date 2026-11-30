package com.teachme.education.service;

import com.teachme.education.domain.SchoolClass;
import com.teachme.education.domain.StudentProfile;
import com.teachme.education.dto.PublicUserResponse;
import com.teachme.education.repository.SchoolClassRepository;
import com.teachme.education.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StudentProfileService {
    private final StudentProfileRepository profiles;
    private final SchoolClassRepository schoolClasses;
    private final AuthAuthorizationClient authorization;
    private final AuditService audit;

    @Transactional
    public StudentProfile register(UUID userId, String fullName, String classId, boolean guardianConsent) {
        if (!guardianConsent) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le consentement parental ou personnel est requis.");
        }
        SchoolClass schoolClass = schoolClasses.findById(classId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable."));
        StudentProfile existing = profiles.findById(userId).orElse(null);
        if (existing != null) return existing;
        StudentProfile created = profiles.save(StudentProfile.register(userId, fullName, schoolClass.getId(), Instant.now()));
        audit.record(userId, "STUDENT_PROFILE_CREATED", "student_profile", userId.toString(), schoolClass.getId());
        return created;
    }

    @Transactional(readOnly = true)
    public PublicUserResponse get(UUID userId, Jwt identity) {
        authorization.currentAuthorization(userId);
        StudentProfile profile = profiles.findById(userId).orElse(null);
        SchoolClass schoolClass = profile == null
                ? null
                : schoolClasses.findById(profile.getClassId()).orElse(null);
        return PublicUserResponse.from(identity, profile, schoolClass);
    }

    @Transactional(readOnly = true)
    public InternalProfile internalProfile(UUID userId) {
        return profiles.findById(userId)
                .map(profile -> new InternalProfile(profile.getUserId(), profile.getClassId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil introuvable."));
    }

    @Transactional(readOnly = true)
    public List<InternalProfile> internalProfilesForClass(String classId) {
        return profiles.findAllByClassId(classId).stream()
                .map(profile -> new InternalProfile(profile.getUserId(), profile.getClassId()))
                .toList();
    }

    @Transactional
    public PublicUserResponse update(
            UUID userId,
            Jwt identity,
            String fullName,
            String classId,
            String bio,
            Integer avatarId
    ) {
        AuthAuthorizationClient.Authorization access = authorization.currentAuthorization(userId);
        if (!"VALIDE".equals(access.status())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le compte doit être validé avant cette modification.");
        }
        SchoolClass schoolClass = schoolClasses.findById(classId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Classe introuvable."));
        StudentProfile profile = profiles.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil introuvable."));
        if (!"SUPERADMIN".equals(access.role()) && !profile.getClassId().equals(classId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul le superadmin peut modifier la classe associée.");
        }
        profile.update(fullName.trim(), schoolClass.getId(), bio, avatarId);
        UUID actorId;
        try {
            actorId = UUID.fromString(identity.getSubject());
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session invalide.");
        }
        audit.record(actorId, "STUDENT_PROFILE_UPDATED", "student_profile", userId.toString(), schoolClass.getId());
        return PublicUserResponse.from(identity, profile, schoolClass);
    }

    public record InternalProfile(UUID userId, String classId) {
    }

}