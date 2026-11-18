import crypto from 'node:crypto';
import { type StoredUser, type TeachMeDatabase } from '../store/jsonStore.js';
import { ConflictError, UnauthorizedError } from '../errors.js';
import type { UserRole } from '@teachme/shared';
import type { TeachMeServiceDeps } from './teachMeService.types.js';
import * as user from './teachmeService.userHelpers.js';
import * as community from './teachmeService.communityHelpers.js';
import * as sessions from './teachmeService.sessionHelpers.js';

export function createTeachMeServiceRuntime(deps: TeachMeServiceDeps) {
  const { store, hasher } = deps;
  const rng = deps.randomSource ?? Math.random;
  const demoMode = deps.demoMode ?? false;
  const { SESSION_REGISTRATION_CUTOFF_MS, getSessionEnd, advanceSessionSchedule } = { ...user, ...community, ...sessions };

  const processScheduledSessions = async (): Promise<string[]> => {
    const snapshot = await store.read();
    const now = Date.now();
    const hasDueSession = snapshot.sessions.some((session) => {
      if (session.statut === 'ANNULEE' || session.statut === 'TERMINEE') return false;
      const start = Date.parse(session.dateHeure);
      const end = getSessionEnd(session);
      return (
        (session.statut === 'OUVERTE' && now >= start - SESSION_REGISTRATION_CUTOFF_MS) ||
        (session.statut === 'TIRAGE_EFFECTUE' && now >= start) ||
        now >= end
      );
    });
    if (!hasDueSession) return [];

    return store.update((db) => {
      const updateTime = Date.now();
      return db.sessions
        .filter((session) => advanceSessionSchedule(session, updateTime, rng))
        .map((session) => session.id);
    });
  };

  const findUserOrThrow = (db: TeachMeDatabase, userId: string): StoredUser => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new UnauthorizedError('Session invalide ou utilisateur introuvable.');
    return user;
  };

  const createVerificationToken = (): { token: string; tokenHash: string; expiresAt: string } => {
    const token = crypto.randomBytes(32).toString('base64url');
    return {
      token,
      tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
  };

  const assertUniqueCredentials = (
    db: TeachMeDatabase,
    identifiant: string,
    emailFoyer: string,
  ): void => {
    if (db.users.some((u) => u.identifiant.toLowerCase() === identifiant.toLowerCase())) {
      throw new ConflictError('Cet identifiant est déjà utilisé.');
    }
    if (db.users.some((u) => u.emailFoyer.trim().toLowerCase() === emailFoyer.toLowerCase())) {
      throw new ConflictError('Cette adresse email est déjà associée à un compte.');
    }
  };

  const makePendingUser = async (
    input: {
      identifiant: string;
      emailFoyer: string;
      nomComplet: string;
      classeId: string | null;
    },
    role: UserRole,
  ): Promise<{ user: StoredUser; token: string }> => {
    const token = createVerificationToken();
    const initialPasswordHash = await hasher.hash(crypto.randomBytes(48).toString('base64url'));
    const user: StoredUser = {
      id: `usr-${crypto.randomUUID()}`,
      identifiant: input.identifiant.trim().toLowerCase(),
      emailFoyer: input.emailFoyer.trim().toLowerCase(),
      nomComplet: input.nomComplet.trim(),
      passwordHash: initialPasswordHash,
      role,
      statut: 'EN_ATTENTE',
      classeId: input.classeId,
      bio: '',
      createdAt: new Date().toISOString(),
      emailVerifiedAt: null,
      emailVerificationTokenHash: token.tokenHash,
      emailVerificationExpiresAt: token.expiresAt,
      requiresPasswordSetup: true,
      requiresEmailVerification: true,
    };
    return { user, token: token.token };
  };


  return { ...deps, rng, demoMode, processScheduledSessions, findUserOrThrow, createVerificationToken, assertUniqueCredentials, makePendingUser, ...user, ...community, ...sessions };
}

export type TeachMeServiceRuntime = ReturnType<typeof createTeachMeServiceRuntime>;
