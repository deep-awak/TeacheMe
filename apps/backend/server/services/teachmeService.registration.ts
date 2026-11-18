import crypto from 'node:crypto';
import { ensureDefaultLibraryFolders, type StoredUser } from '../store/jsonStore.js';
import { ValidationError } from '../errors.js';
import type { PublicUser, RegisterInput, SchoolClass } from '@teachme/shared';
import { assignStudentToClassGroup } from '../store/jsonStore.js';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class AccountRegistrationService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, hasher, assertUniqueCredentials, toPublicUser } = this.runtime;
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
    ): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      const now = new Date().toISOString();
      const user: StoredUser = {
        id: `usr-${crypto.randomUUID()}`,
        identifiant: input.identifiant.trim().toLowerCase(),
        emailFoyer: input.emailFoyer.trim().toLowerCase(),
        nomComplet: input.nomComplet.trim(),
        passwordHash,
        role: 'ETUDIANT_EXTERNE',
        statut: 'VALIDE',
        classeId: input.classeId,
        bio: '',
        createdAt: now,
        emailVerifiedAt: null,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
        requiresPasswordSetup: false,
        requiresEmailVerification: false,
      };
      return store.update((db) => {
        const existingByIdentifiant = db.users.find(
          (candidate) => candidate.identifiant.toLowerCase() === user.identifiant,
        );
        const existingByEmail = db.users.find(
          (candidate) => candidate.emailFoyer.trim().toLowerCase() === user.emailFoyer,
        );
        const canCompletePendingRegistration =
          existingByIdentifiant &&
          existingByEmail?.id === existingByIdentifiant.id &&
          existingByIdentifiant.role === 'ETUDIANT_EXTERNE' &&
          existingByIdentifiant.statut === 'EN_ATTENTE' &&
          !existingByIdentifiant.emailVerifiedAt &&
          existingByIdentifiant.requiresPasswordSetup;

        if ((existingByIdentifiant || existingByEmail) && !canCompletePendingRegistration) {
          assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        }

        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }

        if (canCompletePendingRegistration) {
          existingByIdentifiant.nomComplet = user.nomComplet;
          existingByIdentifiant.passwordHash = user.passwordHash;
          existingByIdentifiant.classeId = user.classeId;
          existingByIdentifiant.statut = 'VALIDE';
          existingByIdentifiant.emailVerificationTokenHash = null;
          existingByIdentifiant.emailVerificationExpiresAt = null;
          existingByIdentifiant.requiresPasswordSetup = false;
          existingByIdentifiant.requiresEmailVerification = false;
          assignStudentToClassGroup(db, existingByIdentifiant);
          return toPublicUser(existingByIdentifiant, db.classes);
        }

        db.users.push(user);
        assignStudentToClassGroup(db, user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
    },
    };
  }
}
