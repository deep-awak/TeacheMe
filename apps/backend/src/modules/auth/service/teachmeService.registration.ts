import crypto from 'node:crypto';
import type { StoredUser } from '@/types/database.js';
import { ValidationError } from '@/lib/errors.js';
import { assignStudentToClassGroup, ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { PublicUser, RegisterInput, SchoolClass } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import type { VerificationAccountResult } from '@/types/auth.js';

export class AccountRegistrationService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      hasher,
      emailVerificationEnabled,
      assertUniqueCredentials,
      toPublicUser,
      createVerificationCode,
      ensureUserDriveWorkspace,
    } = this.runtime;
    return {
    async listClasses(): Promise<SchoolClass[]> {
      const db = await store.read();
      return db.classes;
    },

    async getUserById(userId: string): Promise<PublicUser | null> {
      const db = await store.read();
      const user = db.users.find((u) => u.id === userId);
      if (!user) return null;
      return toPublicUser(user, db.classes);
    },

    async register(
      input: RegisterInput,
    ): Promise<VerificationAccountResult> {
      const passwordHash = await hasher.hash(input.password);
      const id = `usr-${crypto.randomUUID()}`;
      const verification = emailVerificationEnabled ? createVerificationCode(id) : null;
      const now = new Date().toISOString();
      const user: StoredUser = {
        id,
        identifiant: input.identifiant.trim().toLowerCase(),
        emailFoyer: input.emailFoyer.trim().toLowerCase(),
        nomComplet: input.nomComplet.trim(),
        passwordHash,
        role: 'ETUDIANT_EXTERNE',
        statut: emailVerificationEnabled ? 'EN_ATTENTE' : 'VALIDE',
        classeId: input.classeId,
        bio: '',
        createdAt: now,
        emailVerifiedAt: emailVerificationEnabled ? null : now,
        emailVerificationTokenHash: verification ? verification.tokenHash : null,
        emailVerificationExpiresAt: verification ? verification.expiresAt : null,
        requiresPasswordSetup: false,
        requiresEmailVerification: emailVerificationEnabled,
      };
      const createdUser = await store.update((db) => {
        assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }

        db.users.push(user);
        if (!emailVerificationEnabled) {
          assignStudentToClassGroup(db, user);
        }
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
      try {
        await ensureUserDriveWorkspace(user.id);
      } catch {
        // Provisioned lazily on first library access if Drive API is temporarily unavailable.
      }
      return { user: createdUser, verificationCode: verification?.code ?? '' };
    },
    };
  }
}
