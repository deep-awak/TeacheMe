package com.teachme.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuthUser {
    @Id
    private UUID id;

    @Column(name = "google_subject", unique = true, length = 255)
    private String googleSubject;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(nullable = false, unique = true, length = 40)
    private String identifiant;

    @Column(name = "full_name", nullable = false, length = 80)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", nullable = false, length = 20)
    private AccountStatus accountStatus;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    private AuthUser(UUID id, String googleSubject, String email, String identifiant, String fullName) {
        this.id = id;
        this.googleSubject = googleSubject;
        this.email = email;
        this.identifiant = identifiant;
        this.fullName = fullName;
        this.role = UserRole.ETUDIANT_BENEFICIAIRE;
        this.accountStatus = AccountStatus.EN_ATTENTE;
        this.emailVerified = true;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public static AuthUser pendingStudent(
            UUID id,
            String googleSubject,
            String email,
            String identifiant,
            String fullName
    ) {
        return new AuthUser(id, googleSubject, email, identifiant, fullName);
    }

    public static AuthUser firstSuperAdmin(
            UUID id,
            String googleSubject,
            String email,
            String identifiant,
            String fullName
    ) {
        AuthUser user = new AuthUser(id, googleSubject, email, identifiant, fullName);
        user.promoteToFirstSuperAdmin();
        return user;
    }

    public static AuthUser preProvisionedStudent(UUID id, String email, String identifiant, String fullName) {
        AuthUser user = new AuthUser(id, null, email, identifiant, fullName);
        user.emailVerified = false;
        return user;
    }

    public void linkGoogleSubject(String subject, String verifiedEmail) {
        if (googleSubject != null && !googleSubject.equals(subject)) {
            throw new IllegalStateException("This account is already linked to another Google identity.");
        }
        googleSubject = subject;
        email = verifiedEmail;
        emailVerified = true;
    }

    public void updateAccountStatus(AccountStatus accountStatus) {
        this.accountStatus = accountStatus;
    }

    public void promoteToFirstSuperAdmin() {
        role = UserRole.SUPERADMIN;
        accountStatus = AccountStatus.VALIDE;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

}