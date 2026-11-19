import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../../../lib/errors.js';
import type { BulletinAuditEntry, DecryptedBulletin } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';

export class BulletinAuditService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, encryption, findUserOrThrow } = this.runtime;
    return {
    async decryptBulletinAsSuperadmin(actorId: string, bulletinId: string): Promise<DecryptedBulletin> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        // RG-17: Strictly forbidden for anyone except Superadmin (even the student themselves cannot read decrypted vault via API!)
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Déchiffrement strictement réservé au superadmin de l’ONG.');
        }

        const bulletin = db.bulletins.find((b) => b.id === bulletinId);
        if (!bulletin) throw new NotFoundError('Bulletin introuvable.');

        const decryptedJson = encryption.decrypt(bulletin.encryptedPayload);
        const content = JSON.parse(decryptedJson) as {
          etablissement: string;
          moyenneGenerale: number;
          redoublement: boolean;
          matieresNotes: string;
          appreciation: string;
        };

        const student = db.users.find((u) => u.id === bulletin.etudiantId);
        const cls = student?.classeId ? db.classes.find((c) => c.id === student.classeId) : undefined;

        const audit: BulletinAuditEntry = {
          id: `aud-${crypto.randomUUID().slice(0, 8)}`,
          bulletinId: bulletin.id,
          etudiantNom: student?.nomComplet ?? 'Étudiant',
          periode: bulletin.periode,
          superadminIdentifiant: actor.identifiant,
          accessedAt: new Date().toISOString(),
        };
        db.bulletinAudits.unshift(audit);

        return {
          id: bulletin.id,
          etudiantId: bulletin.etudiantId,
          etudiantNom: student?.nomComplet ?? 'Étudiant',
          etudiantIdentifiant: student?.identifiant ?? 'etudiant',
          classeNom: cls?.nom ?? 'Non rattachée',
          periode: bulletin.periode,
          fingerprint: bulletin.fingerprint,
          hasAttachment: Boolean(bulletin.attachmentStorageKey),
          attachmentName: bulletin.attachmentName,
          createdAt: bulletin.createdAt,
          etablissement: content.etablissement,
          moyenneGenerale: content.moyenneGenerale,
          redoublement: content.redoublement,
          matieresNotes: content.matieresNotes,
          appreciation: content.appreciation,
        };
      });
    },

    async listBulletinAudits(actorId: string): Promise<BulletinAuditEntry[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Journal d’audit réservé au superadmin.');
      }
      return db.bulletinAudits;
    },
    };
  }
}
