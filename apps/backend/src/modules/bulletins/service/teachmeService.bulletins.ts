import crypto from 'node:crypto';
import { detectAllowedMimeAndExt } from '../../../lib/storage/fileStorage.js';
import type { StoredBulletin } from '../../../types/database.js';
import { ForbiddenError, ValidationError } from '../../../lib/errors.js';
import type { BulletinSummary, DepositBulletinInput } from '@teachme/shared';
import type { TeachMeServiceRuntime } from '../../../types/services.js';
import type { BulletinAttachmentInput } from '../../../types/bulletins.js';

export class BulletinService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, encryption, fileStorage, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async depositBulletin(
      actorId: string,
      input: DepositBulletinInput,
      attachment?: BulletinAttachmentInput,
    ): Promise<BulletinSummary> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);
      if (actorCheck.role !== 'ETUDIANT_BENEFICIAIRE') {
        throw new ForbiddenError('Le dépôt de bulletin est réservé aux étudiants bénéficiaires de l’ONG.');
      }

      const plaintext = JSON.stringify({
        etablissement: input.etablissement,
        moyenneGenerale: input.moyenneGenerale,
        redoublement: input.redoublement,
        matieresNotes: input.matieresNotes,
        appreciation: input.appreciation ?? '',
      });
      const encrypted = encryption.encrypt(plaintext);

      let attachmentKey: string | null = null;
      let attachmentName: string | null = null;
      if (attachment) {
        const detected = detectAllowedMimeAndExt(attachment.buffer, '', attachment.originalName);
        if (!detected.valid) {
          throw new ValidationError('Pièce jointe invalide (PDF ou document texte requis).');
        }
        attachmentKey = await fileStorage.put(attachment.buffer, detected.ext);
        attachmentName = attachment.originalName;
      }

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        const cls = actor.classeId ? db.classes.find((c) => c.id === actor.classeId) : undefined;
        const bulletin: StoredBulletin = {
          id: `bul-${crypto.randomUUID().slice(0, 8)}`,
          etudiantId: actor.id,
          periode: input.periode,
          encryptedPayload: encrypted.payload,
          fingerprint: encrypted.fingerprint,
          attachmentStorageKey: attachmentKey,
          attachmentName,
          profileSummaryConsent: input.consentementProfil,
          createdAt: new Date().toISOString(),
        };
        db.bulletins.unshift(bulletin);

        return {
          id: bulletin.id,
          etudiantId: actor.id,
          etudiantNom: actor.nomComplet,
          etudiantIdentifiant: actor.identifiant,
          classeNom: cls?.nom ?? 'Non rattachée',
          periode: bulletin.periode,
          fingerprint: bulletin.fingerprint,
          hasAttachment: Boolean(bulletin.attachmentStorageKey),
          attachmentName: bulletin.attachmentName,
          createdAt: bulletin.createdAt,
        };
      });
    },

    async listBulletinSummaries(actorId: string): Promise<BulletinSummary[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      // RG-17: Superadmin sees all bulletin summaries; Beneficiary student only sees confirmation metadata of their own submissions (never decrypted notes via student API)
      const list = actor.role === 'SUPERADMIN'
        ? db.bulletins
        : db.bulletins.filter((b) => b.etudiantId === actor.id);

      return list.map((b) => {
        const student = db.users.find((u) => u.id === b.etudiantId);
        const cls = student?.classeId ? db.classes.find((c) => c.id === student.classeId) : undefined;
        return {
          id: b.id,
          etudiantId: b.etudiantId,
          etudiantNom: student?.nomComplet ?? 'Étudiant',
          etudiantIdentifiant: student?.identifiant ?? 'etudiant',
          classeNom: cls?.nom ?? 'Non rattachée',
          periode: b.periode,
          fingerprint: b.fingerprint,
          hasAttachment: Boolean(b.attachmentStorageKey),
          attachmentName: b.attachmentName,
          createdAt: b.createdAt,
        };
      });
    },
    };
  }
}
