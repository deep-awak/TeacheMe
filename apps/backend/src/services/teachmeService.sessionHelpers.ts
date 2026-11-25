import type { StoredSession, StoredUser, TeachMeDatabase } from '@/types/database.js';
import type { SchoolClass, StudySession } from '@teachme/shared';

export const SESSION_REGISTRATION_CUTOFF_MS = 5 * 60 * 1000;

export const getSessionClassIds = (session: StoredSession): string[] =>
  session.classeIds?.length ? session.classeIds : [session.classeId];

export const getSessionEnd = (session: StoredSession): number =>
  session.dateFin
    ? Date.parse(session.dateFin)
    : Date.parse(session.dateHeure) + session.dureeMinutes * 60_000;

export const advanceSessionSchedule = (
  session: StoredSession,
  now: number,
  random: () => number,
): boolean => {
  const originalStatus = session.statut;
  const start = Date.parse(session.dateHeure);
  const end = getSessionEnd(session);
  if (!Number.isFinite(start) || !Number.isFinite(end) || session.statut === 'ANNULEE') {
    return false;
  }

  if (session.statut === 'OUVERTE' && now >= start - SESSION_REGISTRATION_CUTOFF_MS) {
    session.selectionnesIds = [...session.inscritsIds].slice(0, session.nbPlaces);
    session.statut = 'TIRAGE_EFFECTUE';
  }
  if (now >= start && session.statut === 'TIRAGE_EFFECTUE') {
    session.statut = 'EN_COURS';
  }
  if (now >= end && session.statut !== 'TERMINEE') {
    session.statut = 'TERMINEE';
  }
  return originalStatus !== 'TERMINEE' && session.statut === 'TERMINEE';
};

export const toStudySession = (
  db: TeachMeDatabase,
  session: StoredSession,
  actor: StoredUser,
  now: number,
): StudySession => {
  const targetClassIds = getSessionClassIds(session);
  const targetClasses = targetClassIds
    .map((id) => db.classes.find((candidate) => candidate.id === id))
    .filter((schoolClass): schoolClass is SchoolClass => Boolean(schoolClass));
  const canSeeParticipants =
    now >= Date.parse(session.dateHeure) - SESSION_REGISTRATION_CUTOFF_MS &&
    (actor.role === 'SUPERADMIN' ||
      session.animateurId === actor.id ||
      Boolean(actor.classeId && targetClassIds.includes(actor.classeId)));
  const animateur = db.users.find((candidate) => candidate.id === session.animateurId);
  const inscritsIds = canSeeParticipants ? [...session.inscritsIds] : [];
  const selectionnesIds = canSeeParticipants ? [...session.selectionnesIds] : [];
  const end = getSessionEnd(session);

  return {
    ...session,
    classeIds: targetClassIds,
    classeNoms: targetClasses.map((schoolClass) => schoolClass.nom),
    animateurNom: animateur?.nomComplet ?? 'Animateur',
    animateurIdentifiant: animateur?.identifiant ?? 'animateur',
    classeNom: targetClasses.map((schoolClass) => schoolClass.nom).join(', ') || 'Classe',
    dateFin: new Date(end).toISOString(),
    dureeMinutes: Math.round((end - Date.parse(session.dateHeure)) / 60_000),
    inscritsIds,
    selectionnesIds,
    inscritsCount: session.inscritsIds.length,
    selectionnesCount: session.selectionnesIds.length,
    isInscrit: session.inscritsIds.includes(actor.id),
    isSelectionne: session.selectionnesIds.includes(actor.id),
    participantsVisible: canSeeParticipants,
    invitedIds: [...(session.invitedIds ?? [])],
    acceptedInviteIds: [...(session.acceptedInviteIds ?? [])],
    declinedInviteIds: [...(session.declinedInviteIds ?? [])],
    invitationStatus: (session.acceptedInviteIds ?? []).includes(actor.id)
      ? 'ACCEPTEE'
      : (session.declinedInviteIds ?? []).includes(actor.id)
        ? 'REFUSEE'
        : null,
    inscritsDetails: canSeeParticipants
      ? session.inscritsIds.map((userId) => {
        const user = db.users.find((candidate) => candidate.id === userId);
        return {
          id: userId,
          nomComplet: user?.nomComplet ?? 'Étudiant',
          identifiant: user?.identifiant ?? 'etudiant',
          selectionne: session.selectionnesIds.includes(userId),
        };
      })
      : [],
  };
};

