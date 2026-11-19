import crypto from 'node:crypto';
import { assignStudentToClassGroup, ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { StoredUser } from '@/types/database.js';
import { ConflictError, ForbiddenError, ValidationError } from '@/lib/errors.js';
import type { CreateBeneficiaryInput, PublicUser } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import type {
  BootstrapSuperadminInput,
  ResendVerificationRecipient,
  VerificationAccountResult,
} from '@/types/auth.js';

export class BeneficiaryAccountService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      hasher,
      findUserOrThrow,
      createVerificationCode,
      verificationCodeMatches,
      assertUniqueCredentials,
      makePendingUser,
      toPublicUser,
      ensureUserDriveWorkspace,
    } = this.runtime;
    const provisionDriveBestEffort = async (userId: string): Promise<void> => {
      try {
        await ensureUserDriveWorkspace(userId);
      } catch {
        // Provisioned lazily on first library access if Drive API is temporarily unavailable.
      }
    };
    return {
    async bootstrapSuperadmin(input: BootstrapSuperadminInput): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      const created = await store.update((db) => {
        if (db.users.length > 0) {
          throw new ConflictError('Le compte superadmin initial existe déjà.');
        }
        const identifiant = input.identifiant.trim().toLowerCase();
        const emailFoyer = input.emailFoyer.trim().toLowerCase();
        assertUniqueCredentials(db, identifiant, emailFoyer);
        const now = new Date().toISOString();
        const user: StoredUser = {
          id: `usr-${crypto.randomUUID()}`,
          identifiant,
          emailFoyer,
          nomComplet: input.nomComplet.trim(),
          passwordHash,
          role: 'SUPERADMIN',
          statut: 'VALIDE',
          classeId: null,
          bio: '',
          createdAt: now,
          emailVerifiedAt: now,
          emailVerificationTokenHash: null,
          emailVerificationExpiresAt: null,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
      await provisionDriveBestEffort(created.id);
      return created;
    },

    async createBeneficiary(
      actorId: string,
      input: CreateBeneficiaryInput,
    ): Promise<VerificationAccountResult> {
      const { user, code } = await makePendingUser(input, 'ETUDIANT_BENEFICIAIRE');
      const created = await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer un compte bénéficiaire.');
        }
        assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) throw new ValidationError('La classe sélectionnée n’existe pas.');
        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return { user: toPublicUser(user, db.classes), verificationCode: code };
      });
      await provisionDriveBestEffort(created.user.id);
      return created;
    },

    async verifyEmail(email: string, code: string, newPassword?: string): Promise<PublicUser> {
      const normalizedEmail = email.trim().toLowerCase();
      const verified = await store.update(async (db) => {
        const user = db.users.find((candidate) => candidate.emailFoyer.toLowerCase() === normalizedEmail);
        const expiresAt = user?.emailVerificationExpiresAt
          ? Date.parse(user.emailVerificationExpiresAt)
          : Number.NaN;
        if (
          !user ||
          !user.emailVerificationTokenHash ||
          !verificationCodeMatches(user.id, code, user.emailVerificationTokenHash) ||
          !Number.isFinite(expiresAt) ||
          expiresAt <= Date.now()
        ) {
          throw new ValidationError('Le code de vérification est invalide ou expiré.');
        }
        if (user.requiresPasswordSetup && !newPassword) {
          throw new ValidationError('Choisissez un mot de passe pour activer ce compte.');
        }
        if (newPassword) user.passwordHash = await hasher.hash(newPassword);
        user.emailVerifiedAt = new Date().toISOString();
        user.emailVerificationTokenHash = null;
        user.emailVerificationExpiresAt = null;
        user.requiresPasswordSetup = false;
        user.requiresEmailVerification = false;
        if (user.statut !== 'SUSPENDU') user.statut = 'VALIDE';
        if (user.role === 'ETUDIANT_EXTERNE') assignStudentToClassGroup(db, user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
      await provisionDriveBestEffort(verified.id);
      return verified;
    },

    async prepareVerificationResend(
      email: string,
    ): Promise<ResendVerificationRecipient> {
      const normalizedEmail = email.trim().toLowerCase();
      return store.update((db) => {
        const user = db.users.find((candidate) => candidate.emailFoyer.toLowerCase() === normalizedEmail);
        if (!user || user.emailVerifiedAt || user.requiresEmailVerification === false) return null;
        const verification = createVerificationCode(user.id);
        user.emailVerificationTokenHash = verification.tokenHash;
        user.emailVerificationExpiresAt = verification.expiresAt;
        return { email: user.emailFoyer, name: user.nomComplet, code: verification.code };
      });
    },
    };
  }
}
