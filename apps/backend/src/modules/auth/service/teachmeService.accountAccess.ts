import { ConflictError, ForbiddenError, UnauthorizedError, ValidationError } from '@/lib/errors.js';
import type { LoginInput, PublicUser, UpdateProfileInput } from '@teachme/shared';
import { assignStudentToClassGroup } from '@/models/jsonStore.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';

export class AccountAccessService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, hasher, emailVerificationEnabled, findUserOrThrow, toPublicUser, assertValidatedAccount } = this.runtime;
    return {
    async login(input: LoginInput): Promise<PublicUser> {
      const db = await store.read();
      const user = db.users.find(
        (u) => u.identifiant.toLowerCase() === input.identifiant.trim().toLowerCase(),
      );
      if (!user) {
        throw new UnauthorizedError('Identifiant ou mot de passe incorrect.');
      }
      const valid = await hasher.verify(input.password, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedError('Identifiant ou mot de passe incorrect.');
      }
      if (user.requiresPasswordSetup) {
        throw new ForbiddenError('Définissez votre mot de passe avant de vous connecter.');
      }
      if (emailVerificationEnabled && user.requiresEmailVerification !== false && !user.emailVerifiedAt) {
        throw new ForbiddenError('Vérifiez votre adresse email avant de vous connecter.');
      }
      assertValidatedAccount(user);
      return toPublicUser(user, db.classes);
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
