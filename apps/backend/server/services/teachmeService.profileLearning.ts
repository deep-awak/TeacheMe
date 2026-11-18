import type { ProfileLearningData } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class ProfileLearningService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, encryption, findUserOrThrow, parseBulletinSubjects, assertValidatedAccount } = this.runtime;
    return {
    async getProfileLearning(actorId: string): Promise<ProfileLearningData> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
      const bulletins = db.bulletins
        .filter((bulletin) => bulletin.etudiantId === actor.id && bulletin.profileSummaryConsent === true)
        .map((bulletin) => {
          const decrypted = JSON.parse(encryption.decrypt(bulletin.encryptedPayload)) as Record<string, unknown>;
          const average = decrypted['moyenneGenerale'];
          const rawSubjects = decrypted['matieresNotes'];
          if (
            typeof average !== 'number' ||
            !Number.isFinite(average) ||
            average < 0 ||
            average > 20 ||
            typeof rawSubjects !== 'string'
          ) {
            throw new Error(`Le bulletin ${bulletin.id} contient des données de notes invalides.`);
          }
          return {
            id: bulletin.id,
            period: bulletin.periode,
            average,
            createdAt: bulletin.createdAt,
            subjects: parseBulletinSubjects(rawSubjects),
          };
        })
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
      const badges = (db.profileBadges ?? [])
        .filter((badge) => badge.userId === actor.id)
        .map((badge) => ({
          id: badge.id,
          code: badge.code,
          title: badge.title,
          description: badge.description,
          category: badge.category,
          earnedAt: badge.earnedAt,
        }))
        .sort((left, right) => right.earnedAt.localeCompare(left.earnedAt));
      return { bulletins, badges };
    },
    };
  }
}
