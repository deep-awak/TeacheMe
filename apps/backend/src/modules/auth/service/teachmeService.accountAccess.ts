import crypto from 'node:crypto';
import { AppError, ConflictError, ForbiddenError, UnauthorizedError, ValidationError } from '@/lib/errors.js';
import type { LoginInput, PublicUser, UpdateProfileInput } from '@teachme/shared';
import { assignStudentToClassGroup, ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { StoredUser, TeachMeDatabase } from '@/types/database.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';

export type GoogleSignInResolution =
  | { outcome: 'SIGNED_IN'; user: PublicUser }
  | { outcome: 'NEEDS_FIRST_PASSWORD_LOGIN'; email: string }
  | { outcome: 'ACCOUNT_NOT_FOUND'; email: string; name: string }
  | {
      outcome: 'NEEDS_PASSWORD_SETUP';
      existingUserId: string | null;
      email: string;
      name: string;
    };

function generateUniqueIdentifiant(db: TeachMeDatabase, email: string): string {
  const localPart = (email.split('@')[0] ?? 'eleve')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^[._-]+|[._-]+$/g, '');
  const base = (localPart.length >= 3 ? localPart : `eleve.${localPart || 'teachme'}`).slice(0, 32);
  let candidate = base;
  let attempt = 1;
  while (db.users.some((u) => u.identifiant.toLowerCase() === candidate.toLowerCase())) {
    attempt += 1;
    const suffix = String(attempt);
    candidate = `${base.slice(0, Math.max(3, 39 - suffix.length))}.${suffix}`;
  }
  return candidate;
}

export class AccountAccessService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      hasher,
      emailVerificationEnabled,
      findUserOrThrow,
      toPublicUser,
      assertValidatedAccount,
      ensureUserDriveWorkspace,
    } = this.runtime;

    const provisionDriveBestEffort = async (userId: string): Promise<void> => {
      try {
        await ensureUserDriveWorkspace(userId);
      } catch {
        // Provisioned lazily on first library access if Drive API is temporarily unavailable.
      }
    };

    const loginWithStatus = async (
      input: LoginInput,
    ): Promise<{ user: PublicUser; accountJustValidated: boolean }> => {
      const needle = input.identifiant.trim().toLowerCase();
      const snapshot = await store.read();
      const candidate = snapshot.users.find(
        (u) =>
          u.emailFoyer.trim().toLowerCase() === needle ||
          u.identifiant.trim().toLowerCase() === needle,
      );
      if (!candidate) {
        throw new AppError(
          'ACCOUNT_NOT_FOUND',
          401,
          'Aucun compte n’est lié à cet email ou identifiant. Créez un compte pour vous inscrire.',
        );
      }
      const valid = await hasher.verify(input.password, candidate.passwordHash);
      if (!valid) {
        throw new UnauthorizedError('Email, identifiant ou mot de passe incorrect.');
      }
      if (candidate.requiresPasswordSetup) {
        throw new ForbiddenError('Définissez votre mot de passe via Google avant de vous connecter.');
      }
      if (candidate.statut === 'SUSPENDU') {
        throw new ForbiddenError('Ce compte est actuellement suspendu.');
      }

      if (candidate.pendingPasswordValidation) {
        const validatedUser = await store.update((db) => {
          const target = db.users.find((u) => u.id === candidate.id);
          if (!target) {
            throw new UnauthorizedError('Email, identifiant ou mot de passe incorrect.');
          }
          if (target.statut === 'SUSPENDU') {
            throw new ForbiddenError('Ce compte est actuellement suspendu.');
          }
          target.pendingPasswordValidation = false;
          target.statut = 'VALIDE';
          target.emailVerifiedAt = target.emailVerifiedAt ?? new Date().toISOString();
          target.requiresEmailVerification = false;
          if (target.role === 'ETUDIANT_EXTERNE' || target.role === 'ETUDIANT_BENEFICIAIRE') {
            assignStudentToClassGroup(db, target);
          }
          ensureDefaultLibraryFolders(db);
          return toPublicUser(target, db.classes);
        });
        await provisionDriveBestEffort(validatedUser.id);
        return { user: validatedUser, accountJustValidated: true };
      }

      if (emailVerificationEnabled && candidate.requiresEmailVerification !== false && !candidate.emailVerifiedAt) {
        throw new ForbiddenError('Vérifiez votre adresse email avant de vous connecter.');
      }
      assertValidatedAccount(candidate);
      return { user: toPublicUser(candidate, snapshot.classes), accountJustValidated: false };
    };

    return {
    loginWithStatus,

    async login(input: LoginInput): Promise<PublicUser> {
      const result = await loginWithStatus(input);
      return result.user;
    },

    async resolveGoogleSignIn(
      profile: {
        sub: string;
        email: string;
        name: string;
      },
      intent: 'login' | 'register' = 'register',
    ): Promise<GoogleSignInResolution> {
      const normalizedEmail = profile.email.trim().toLowerCase();
      return store.update((db) => {
        const existing = db.users.find(
          (u) =>
            (u.googleSub && u.googleSub === profile.sub) ||
            u.emailFoyer.trim().toLowerCase() === normalizedEmail,
        );
        if (!existing) {
          if (intent === 'login') {
            return {
              outcome: 'ACCOUNT_NOT_FOUND',
              email: normalizedEmail,
              name: profile.name,
            };
          }
          return {
            outcome: 'NEEDS_PASSWORD_SETUP',
            existingUserId: null,
            email: normalizedEmail,
            name: profile.name,
          };
        }
        if (existing.statut === 'SUSPENDU') {
          throw new ForbiddenError('Ce compte est actuellement suspendu.');
        }
        if (existing.requiresPasswordSetup) {
          return {
            outcome: 'NEEDS_PASSWORD_SETUP',
            existingUserId: existing.id,
            email: existing.emailFoyer,
            name: existing.nomComplet,
          };
        }
        if (existing.pendingPasswordValidation) {
          return {
            outcome: 'NEEDS_FIRST_PASSWORD_LOGIN',
            email: existing.emailFoyer,
          };
        }
        if (existing.statut !== 'VALIDE') {
          throw new ForbiddenError('Ce compte est en attente de validation.');
        }

        existing.googleSub = profile.sub;
        existing.emailVerifiedAt = existing.emailVerifiedAt ?? new Date().toISOString();
        existing.requiresEmailVerification = false;
        return {
          outcome: 'SIGNED_IN',
          user: toPublicUser(existing, db.classes),
        };
      });
    },

    async completeGooglePasswordSetup(
      verified: { sub: string; email: string; name: string; existingUserId: string | null },
      input: {
        password: string;
        classeId?: string;
        nomComplet?: string;
        consentementMineur?: boolean;
      },
    ): Promise<{ email: string; userId: string }> {
      const normalizedEmail = verified.email.trim().toLowerCase();
      const passwordHash = await hasher.hash(input.password);
      return store.update((db) => {
        const existing = db.users.find(
          (u) =>
            (verified.existingUserId && u.id === verified.existingUserId) ||
            (u.googleSub && u.googleSub === verified.sub) ||
            u.emailFoyer.trim().toLowerCase() === normalizedEmail,
        );

        if (existing) {
          if (existing.statut === 'SUSPENDU') {
            throw new ForbiddenError('Ce compte est actuellement suspendu.');
          }
          if (!existing.requiresPasswordSetup && !existing.pendingPasswordValidation) {
            throw new ConflictError('Ce compte dispose déjà d’un mot de passe actif. Connectez-vous directement.');
          }
          if (input.classeId && !existing.classeId) {
            const cls = db.classes.find((c) => c.id === input.classeId);
            if (!cls) throw new ValidationError('La classe sélectionnée n’existe pas.');
            existing.classeId = cls.id;
          }
          if (input.nomComplet?.trim()) {
            existing.nomComplet = input.nomComplet.trim();
          }
          existing.googleSub = verified.sub;
          existing.passwordHash = passwordHash;
          existing.requiresPasswordSetup = false;
          existing.pendingPasswordValidation = true;
          existing.statut = 'EN_ATTENTE';
          existing.requiresEmailVerification = false;
          ensureDefaultLibraryFolders(db);
          return { email: existing.emailFoyer, userId: existing.id };
        }

        if (!input.classeId) {
          throw new ValidationError('Veuillez choisir votre classe pour créer votre compte.');
        }
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }
        if (input.consentementMineur !== true) {
          throw new ValidationError('Le consentement parental ou personnel est requis.');
        }

        const created: StoredUser = {
          id: `usr-${crypto.randomUUID()}`,
          identifiant: generateUniqueIdentifiant(db, normalizedEmail),
          emailFoyer: normalizedEmail,
          nomComplet: (input.nomComplet?.trim() || verified.name).slice(0, 80),
          passwordHash,
          role: 'ETUDIANT_EXTERNE',
          statut: 'EN_ATTENTE',
          classeId: cls.id,
          bio: '',
          createdAt: new Date().toISOString(),
          emailVerifiedAt: null,
          emailVerificationTokenHash: null,
          emailVerificationExpiresAt: null,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
          googleSub: verified.sub,
          pendingPasswordValidation: true,
        };
        db.users.push(created);
        ensureDefaultLibraryFolders(db);
        return { email: created.emailFoyer, userId: created.id };
      });
    },

    async updateProfile(userId: string, input: UpdateProfileInput): Promise<PublicUser> {
      return store.update((db) => {
        const user = findUserOrThrow(db, userId);
        if (user.classeId !== input.classeId && db.classGroups.some((group) => group.memberIds.includes(user.id))) {
          throw new ConflictError('La classe ne peut plus être modifiée après l’affectation à un groupe.');
        }
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls && user.role !== 'SUPERADMIN') {
          throw new ValidationError('Classe introuvable.');
        }
        user.nomComplet = input.nomComplet;
        if (cls) user.classeId = cls.id;
        if (typeof input.bio === 'string') user.bio = input.bio;
        if (input.avatarId !== undefined) user.avatarId = input.avatarId;
        assignStudentToClassGroup(db, user);
        return toPublicUser(user, db.classes);
      });
    },
    };
  }
}
