import crypto from 'node:crypto';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../../lib/errors.js';
import type { AccountStatus, PublicUser, SchoolClass } from '@teachme/shared';
import { assignStudentToClassGroup } from '../../../models/jsonStore.js';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class AdminAccountService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, toPublicUser } = this.runtime;
    return {
    async setAccountStatus(actorId: string, targetUserId: string, statut: AccountStatus): Promise<PublicUser> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut valider ou suspendre un compte.');
        }
        const target = db.users.find((u) => u.id === targetUserId);
        if (!target) throw new NotFoundError('Utilisateur introuvable.');
        if (target.role === 'SUPERADMIN') {
          throw new ValidationError('Impossible de modifier le statut du superadmin.');
        }
        target.statut = statut;
        if (statut === 'VALIDE') assignStudentToClassGroup(db, target);
        return toPublicUser(target, db.classes);
      });
    },

    async createClass(actorId: string, nom: string, niveau: string): Promise<SchoolClass> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer une classe.');
        }
        if (db.classes.some(
          (schoolClass) =>
            schoolClass.nom.trim().toLocaleLowerCase('fr') === nom.trim().toLocaleLowerCase('fr') &&
            schoolClass.niveau.trim().toLocaleLowerCase('fr') === niveau.trim().toLocaleLowerCase('fr'),
        )) {
          throw new ConflictError('Cette classe existe déjà pour ce niveau.');
        }
        const cls: SchoolClass = {
          id: `cls-${crypto.randomUUID().slice(0, 8)}`,
          nom,
          niveau,
          createdAt: new Date().toISOString(),
        };
        db.classes.push(cls);
        return cls;
      });
    },
    };
  }
}
