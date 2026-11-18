import crypto from 'node:crypto';
import { ensureDefaultLibraryFolders, type StoredUser } from '../store/jsonStore.js';
import { ConflictError, ForbiddenError, ValidationError } from '../errors.js';
import type { CreateBeneficiaryInput, PublicUser } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class BeneficiaryAccountService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, hasher, findUserOrThrow, createVerificationToken, assertUniqueCredentials, makePendingUser, toPublicUser } = this.runtime;
    return {
    async bootstrapSuperadmin(input: {
      identifiant: string;
      emailFoyer: string;
      nomComplet: string;
      password: string;
    }): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      return store.update((db) => {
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
    },

    async createBeneficiary(
      actorId: string,
      input: CreateBeneficiaryInput,
    ): Promise<{ user: PublicUser; verificationToken: string }> {
      const { user, token } = await makePendingUser(input, 'ETUDIANT_BENEFICIAIRE');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer un compte bénéficiaire.');
        }
        assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) throw new ValidationError('La classe sélectionnée n’existe pas.');
        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return { user: toPublicUser(user, db.classes), verificationToken: token };
      });
    },

    async verifyEmail(token: string, newPassword: string): Promise<PublicUser> {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const passwordHash = await hasher.hash(newPassword);
      return store.update((db) => {
        const user = db.users.find((candidate) => candidate.emailVerificationTokenHash === tokenHash);
        const expiresAt = user?.emailVerificationExpiresAt
          ? Date.parse(user.emailVerificationExpiresAt)
          : Number.NaN;
        if (
          !user ||
          !Number.isFinite(expiresAt) ||
          expiresAt <= Date.now()
        ) {
          throw new ValidationError('Ce lien de vérification est invalide ou expiré.');
        }
        user.passwordHash = passwordHash;
        user.emailVerifiedAt = new Date().toISOString();
        user.emailVerificationTokenHash = null;
        user.emailVerificationExpiresAt = null;
        user.requiresPasswordSetup = false;
        user.requiresEmailVerification = false;
        if (user.statut !== 'SUSPENDU') user.statut = 'VALIDE';
        return toPublicUser(user, db.classes);
      });
    },

    async prepareVerificationResend(
      email: string,
    ): Promise<{ email: string; name: string; token: string } | null> {
      const normalizedEmail = email.trim().toLowerCase();
      const token = createVerificationToken();
      return store.update((db) => {
        const user = db.users.find((candidate) => candidate.emailFoyer.toLowerCase() === normalizedEmail);
        if (!user || user.emailVerifiedAt || user.requiresEmailVerification === false) return null;
        user.emailVerificationTokenHash = token.tokenHash;
        user.emailVerificationExpiresAt = token.expiresAt;
        return { email: user.emailFoyer, name: user.nomComplet, token: token.token };
      });
    },
    };
  }
}
