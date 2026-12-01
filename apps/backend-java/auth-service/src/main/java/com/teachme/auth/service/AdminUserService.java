package com.teachme.auth.service;

import com.teachme.auth.domain.AccountStatus;
import com.teachme.auth.domain.AuthUser;
import com.teachme.auth.domain.StudentRegistrationDetails;
import com.teachme.auth.dto.PublicUserResponse;
import com.teachme.auth.repository.AuthUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminUserService {
    private final AuthUserRepository users;
    private final StudentProfileClient studentProfiles;

    @Transactional(readOnly = true)
    public void requireSuperadmin(UUID userId) {
        AuthUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès réservé à un superadmin validé."));
        if (user.getRole() != com.teachme.auth.domain.UserRole.SUPERADMIN
                || user.getAccountStatus() != AccountStatus.VALIDE) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès réservé à un superadmin validé.");
        }
    }

    @Transactional(readOnly = true)
    public AdminUserPage list(String search, AccountStatus status, String cursor, Integer requestedLimit) {
        String normalizedSearch = search == null ? null : search.trim().toLowerCase(Locale.ROOT);
        List<AuthUser> filtered = users.findAll().stream()
                .filter(user -> status == null || user.getAccountStatus() == status)
                .filter(user -> normalizedSearch == null || normalizedSearch.isBlank()
                        || user.getIdentifiant().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || user.getEmail().toLowerCase(Locale.ROOT).contains(normalizedSearch)
                        || user.getFullName().toLowerCase(Locale.ROOT).contains(normalizedSearch))
                .sorted(Comparator.comparing(AuthUser::getCreatedAt).reversed()
                        .thenComparing(user -> user.getId().toString(), Comparator.reverseOrder()))
                .toList();
        int limit = Math.max(1, Math.min(100, requestedLimit == null ? 20 : requestedLimit));
        CursorPosition position = cursor == null ? null : decodeCursor(cursor);
        List<AuthUser> afterCursor = position == null ? filtered : filtered.stream()
                .filter(user -> user.getCreatedAt().isBefore(position.createdAt())
                        || (user.getCreatedAt().equals(position.createdAt())
                        && user.getId().toString().compareTo(position.id()) < 0))
                .toList();
        List<AuthUser> page = afterCursor.stream().limit(limit + 1L).toList();
        boolean hasMore = page.size() > limit;
        List<AuthUser> items = page.subList(0, Math.min(limit, page.size()));
        String nextCursor = hasMore && !items.isEmpty() ? encodeCursor(items.get(items.size() - 1)) : null;
        return new AdminUserPage(items.stream().map(PublicUserResponse::from).toList(), nextCursor, hasMore, filtered.size());
    }

    @Transactional
    public AuthUser createBeneficiary(CreateBeneficiaryRequest request) {
        String email = request.emailFoyer().trim().toLowerCase(Locale.ROOT);
        AuthUser existing = users.findByEmailIgnoreCase(email).orElse(null);
        if (existing != null && (!existing.getIdentifiant().equals(request.identifiant())
                || existing.getGoogleSubject() != null
                || existing.getRole() != com.teachme.auth.domain.UserRole.ETUDIANT_BENEFICIAIRE)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà pour cette adresse email.");
        }
        if (users.findByIdentifiant(request.identifiant()).filter(user -> existing == null || !user.getId().equals(existing.getId())).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet identifiant est déjà utilisé.");
        }

        AuthUser user = existing == null
                ? AuthUser.preProvisionedStudent(
                        UUID.randomUUID(),
                        email,
                        request.identifiant(),
                        request.nomComplet().trim()
                )
                : existing;
        AuthUser saved = users.save(user);
        studentProfiles.createRegistrationProfile(saved.getId(), new StudentRegistrationDetails(
                request.nomComplet().trim(),
                request.classeId(),
                request.consentementMineur()
        ));
        return saved;
    }

    @Transactional
    public AuthUser updateStatus(UUID userId, AccountStatus status) {
        AuthUser user = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Compte introuvable."));
        if (user.getRole() == com.teachme.auth.domain.UserRole.SUPERADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Le statut du superadmin ne peut pas être modifié ici.");
        }
        if (status == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Statut invalide.");
        }
        user.updateAccountStatus(status);
        return users.save(user);
    }

    private CursorPosition decodeCursor(String cursor) {
        try {
            String[] parts = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8).split("\\|", 2);
            return new CursorPosition(Instant.parse(parts[0]), parts[1]);
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Curseur de pagination invalide.");
        }
    }

    private String encodeCursor(AuthUser user) {
        String value = user.getCreatedAt() + "|" + user.getId();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    public record CreateBeneficiaryRequest(
            String identifiant,
            String emailFoyer,
            String nomComplet,
            String classeId,
            boolean consentementMineur
    ) {
    }

    public record AdminUserPage(List<PublicUserResponse> items, String nextCursor, boolean hasMore, long totalCount) {
    }

    private record CursorPosition(Instant createdAt, String id) {
    }
}