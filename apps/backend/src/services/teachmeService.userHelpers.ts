import type { StoredUser } from '@/types/database.js';
import { ForbiddenError } from '@/lib/errors.js';
import type { PublicUser, SchoolClass } from '@teachme/shared';

export const parseBulletinSubjects = (raw: string): Array<{ name: string; score: number }> => {
  const subjects: Array<{ name: string; score: number }> = [];
  for (const line of raw.split(/\r?\n/)) {
    const match = /^\s*(.+?)\s*[:–-]\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:\/\s*20)?\s*$/.exec(line);
    if (!match?.[1] || !match[2]) continue;
    const score = Number(match[2].replace(',', '.'));
    if (!Number.isFinite(score) || score < 0 || score > 20) continue;
    subjects.push({ name: match[1].trim(), score });
  }
  return subjects;
};


export function toPublicUser(user: StoredUser, classes: SchoolClass[]): PublicUser {
  const cls = user.classeId ? classes.find((c) => c.id === user.classeId) : undefined;
  let avatarHash = 0;
  for (const character of user.id) avatarHash = (avatarHash * 31 + character.charCodeAt(0)) | 0;
  return {
    id: user.id,
    identifiant: user.identifiant,
    emailFoyer: user.emailFoyer,
    nomComplet: user.nomComplet,
    role: user.role,
    statut: user.statut,
    classeId: user.classeId,
    classeNom: cls ? cls.nom : null,
    bio: user.bio,
    avatarId: user.avatarId ?? (Math.abs(avatarHash) % 24),
    createdAt: user.createdAt,
    emailVerified: Boolean(user.emailVerifiedAt),
    emailVerificationRequired: user.requiresEmailVerification ?? !user.emailVerifiedAt,
    pendingPasswordValidation: Boolean(user.pendingPasswordValidation),
    hasGoogleLinked: Boolean(user.googleSub),
  };
}

export function assertValidatedAccount(user: StoredUser): void {
  if (user.pendingPasswordValidation) {
    throw new ForbiddenError(
      'Connectez-vous une première fois avec votre adresse email et le mot de passe choisi pour valider votre compte.',
    );
  }
  if (user.statut === 'EN_ATTENTE') {
    throw new ForbiddenError('Compte en attente de validation.');
  }
  if (user.statut === 'SUSPENDU') {
    throw new ForbiddenError('Ce compte est actuellement suspendu.');
  }
}

