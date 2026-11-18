import crypto from 'node:crypto';
import { type StoredUser, type TeachMeDatabase } from '../store/jsonStore.js';
import { ConflictError, UnauthorizedError } from '../errors.js';
import type { UserRole } from '@teachme/shared';
import type { TeachMeServiceDeps } from './teachMeService.types.js';
import * as user from './teachmeService.userHelpers.js';
import * as community from './teachmeService.communityHelpers.js';
import * as sessions from './teachmeService.sessionHelpers.js';

export function createTeachMeServiceRuntime(deps: TeachMeServiceDeps) {
  const { store, hasher, verificationPepper } = deps;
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

  const hashVerificationCode = (userId: string, code: string): string =>
    crypto.createHmac('sha256', verificationPepper).update(`${userId}:${code}`).digest('hex');

  const verificationCodeMatches = (userId: string, code: string, storedHash: string): boolean => {
    const expected = Buffer.from(storedHash, 'hex');
    const actual = Buffer.from(hashVerificationCode(userId, code), 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  };

  const createVerificationCode = (
    userId: string,
  ): { code: string; tokenHash: string; expiresAt: string } => {
    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    return {
      code,
      tokenHash: hashVerificationCode(userId, code),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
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
  ): Promise<{ user: StoredUser; code: string }> => {
    const id = `usr-${crypto.randomUUID()}`;
    const verification = createVerificationCode(id);
    const initialPasswordHash = await hasher.hash(crypto.randomBytes(48).toString('base64url'));
    const user: StoredUser = {
      id,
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
      emailVerificationTokenHash: verification.tokenHash,
      emailVerificationExpiresAt: verification.expiresAt,
      requiresPasswordSetup: true,
      requiresEmailVerification: true,
    };
    return { user, code: verification.code };
  };


  return { ...deps, rng, demoMode, processScheduledSessions, findUserOrThrow, createVerificationCode, verificationCodeMatches, assertUniqueCredentials, makePendingUser, ...user, ...community, ...sessions };
}

export type TeachMeServiceRuntime = ReturnType<typeof createTeachMeServiceRuntime>;
