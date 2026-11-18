import type { TeachMeDatabase, StoredUser } from './server/store/jsonStore.js';

export function seedDemoLiveSession(db: TeachMeDatabase, admin: StoredUser, schoolClasses: TeachMeDatabase['classes'], now: Date, nowIso: string): string[] {
const liveTestClass = schoolClasses[0];
if (!liveTestClass) throw new Error('Classe introuvable pour la session Live de test.');
const liveTestParticipants = db.users
  .filter(
    (user) =>
      user.identifiant.startsWith('demo.etudiant') &&
      user.classeId === liveTestClass.id,
  )
  .sort((left, right) => left.identifiant.localeCompare(right.identifiant))
  .slice(0, 4);
if (liveTestParticipants.length < 2) {
  throw new Error('Au moins deux comptes élèves de démonstration sont nécessaires pour le Live.');
}
const liveSessionStart = new Date(now.getTime() - 10 * 60 * 1000);
const liveSessionEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000);
const liveSession = {
  id: 'demo-live-now',
  animateurId: admin.id,
  classeId: liveTestClass.id,
  classeIds: [liveTestClass.id],
  matiere: 'Mathématiques',
  theme: 'Salle Live de test — bienvenue !',
  dateHeure: liveSessionStart.toISOString(),
  dateFin: liveSessionEnd.toISOString(),
  dureeMinutes: 130,
  nbPlaces: 10,
  statut: 'EN_COURS' as const,
  inscritsIds: liveTestParticipants.map((user) => user.id),
  selectionnesIds: liveTestParticipants.map((user) => user.id),
  createdAt: nowIso,
};
const existingLiveSession = db.sessions.find((session) => session.id === liveSession.id);
if (existingLiveSession) Object.assign(existingLiveSession, liveSession);
else db.sessions.push(liveSession);
  return liveTestParticipants.map((user) => user.identifiant);
}
