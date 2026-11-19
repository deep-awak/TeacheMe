import crypto from 'node:crypto';
import type { StoredUser } from '@/types/database.js';
import { ValidationError } from '@/lib/errors.js';
import { ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { PublicUser, RegisterInput, SchoolClass } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import type { VerificationAccountResult } from '@/types/auth.js';

export class AccountRegistrationService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const {
      store,
      hasher,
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
      const verification = createVerificationCode(id);
      const now = new Date().toISOString();
      const user: StoredUser = {
        id,
        identifiant: input.identifiant.trim().toLowerCase(),
        emailFoyer: input.emailFoyer.trim().toLowerCase(),
        nomComplet: input.nomComplet.trim(),
        passwordHash,
        role: 'ETUDIANT_EXTERNE',
        statut: 'EN_ATTENTE',
        classeId: input.classeId,
        bio: '',
        createdAt: now,
        emailVerifiedAt: null,
        emailVerificationTokenHash: verification.tokenHash,
        emailVerificationExpiresAt: verification.expiresAt,
        requiresPasswordSetup: false,
        requiresEmailVerification: true,
      };
      const pendingUser = await store.update((db) => {
        assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }

        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
      try {
        await ensureUserDriveWorkspace(user.id);
      } catch {
        // Provisioned lazily on first library access if Drive API is temporarily unavailable.
      }
      return { user: pendingUser, verificationCode: verification.code };
    },
    };
  }
}
