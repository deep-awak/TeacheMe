import type { EncryptionService } from './server/security/crypto.js';
import type { TeachMeDatabase } from './server/store/jsonStore.js';

export function seedDemoLearningData(db: TeachMeDatabase, now: Date, encryption: EncryptionService): void {
const demoGradePeriods = ['Trimestre 1 · Démo', 'Trimestre 2 · Démo', 'Trimestre 3 · Démo'];
const demoSubjects = ['Mathématiques', 'Français', 'Sciences', 'Histoire'];
const demoBadgeDefinitions = [
  { category: 'QUIZ', title: 'Curiosité en action', description: 'Badge fictif de réussite à un quiz.' },
  { category: 'CONCOURS', title: 'Esprit de compétition', description: 'Badge fictif de participation à un concours.' },
  { category: 'EVENEMENT', title: 'Rencontre découverte', description: 'Badge fictif d’inscription à un événement.' },
  { category: 'ELECTION', title: 'Voix de la classe', description: 'Badge fictif de vie de classe.' },
] as const;
const demoStudents = db.users
  .filter((user) => user.identifiant.startsWith('demo.') && user.role !== 'SUPERADMIN')
  .sort((left, right) => left.identifiant.localeCompare(right.identifiant));
db.profileBadges ??= [];

for (const [studentIndex, student] of demoStudents.entries()) {
  student.avatarId ??= studentIndex % 24;
  for (const [periodIndex, period] of demoGradePeriods.entries()) {
    const bulletinId = `demo-bulletin-${student.id}-${periodIndex + 1}`;
    if (db.bulletins.some((bulletin) => bulletin.id === bulletinId)) continue;
    const scores = demoSubjects.map((_, subjectIndex) => {
      const subjectVariation = ((studentIndex + subjectIndex * 3) % 5) - 2;
      const score = 8 + (studentIndex % 8) + periodIndex * 1.5 + subjectVariation;
      return Math.max(0, Math.min(20, Math.round(score * 10) / 10));
    });
    const encrypted = encryption.encrypt(JSON.stringify({
      etablissement: 'Établissement de démonstration',
      moyenneGenerale: scores.reduce((sum, score) => sum + score, 0) / scores.length,
      redoublement: false,
      matieresNotes: scores
        .map((score, index) => `${demoSubjects[index]} : ${score}/20`)
        .join('\n'),
      appreciation: 'Données fictives destinées à la démonstration.',
    }));
    db.bulletins.push({
      id: bulletinId,
      etudiantId: student.id,
      periode: period,
      encryptedPayload: encrypted.payload,
      fingerprint: encrypted.fingerprint,
      attachmentStorageKey: null,
      attachmentName: null,
      profileSummaryConsent: true,
      createdAt: new Date(now.getTime() - (demoGradePeriods.length - periodIndex) * 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  const badgeCount = 2 + (studentIndex % 3);
  for (let badgeOffset = 0; badgeOffset < badgeCount; badgeOffset += 1) {
    const definition = demoBadgeDefinitions[(studentIndex + badgeOffset) % demoBadgeDefinitions.length];
    if (!definition) continue;
    const code = `demo-profile-${definition.category.toLocaleLowerCase('fr')}`;
    if (db.profileBadges.some((badge) => badge.userId === student.id && badge.code === code)) continue;
    db.profileBadges.push({
      id: `demo-badge-${student.id}-${definition.category.toLocaleLowerCase('fr')}`,
      userId: student.id,
      code,
      title: definition.title,
      description: definition.description,
      category: definition.category,
      earnedAt: new Date(now.getTime() - (badgeOffset + 1) * 35 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }
}
}
