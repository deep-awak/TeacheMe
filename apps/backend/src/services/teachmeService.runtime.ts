import crypto from 'node:crypto';
import type { DefaultDriveFolderKey } from '@teachme/shared';
import type { StoredUser, TeachMeDatabase } from '@/types/database.js';
import { ConflictError, UnauthorizedError } from '@/lib/errors.js';
import { createLocalDriveWorkspaceStorage } from '@/lib/storage/googleDriveService.js';
import { ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { UserRole } from '@teachme/shared';
import type { TeachMeServiceDeps } from '@/types/serviceDependencies.js';
import type { PendingUserInput, PendingUserResult, VerificationCodeRecord } from '@/types/auth.js';
import * as user from '@/services/teachmeService.userHelpers.js';
import * as community from '@/modules/community/service/teachmeService.communityHelpers.js';
import * as sessions from '@/services/teachmeService.sessionHelpers.js';

export function createTeachMeServiceRuntime(deps: TeachMeServiceDeps) {
  const { store, hasher, fileStorage, verificationPepper } = deps;
  const driveStorage = deps.driveStorage ?? createLocalDriveWorkspaceStorage(fileStorage);
  const rng = deps.randomSource ?? Math.random;
  const demoMode = deps.demoMode ?? false;
  const emailVerificationEnabled = deps.emailVerificationEnabled ?? false;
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

  const createVerificationCode = (userId: string): VerificationCodeRecord => {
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
    input: PendingUserInput,
    role: UserRole,
  ): Promise<PendingUserResult> => {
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


  const ensureUserDriveWorkspace = async (
    userId: string,
  ): Promise<{ rootFolderId: string; rootDriveFolderId: string }> => {
    const snapshot = await store.read();
    const userRecord = snapshot.users.find((candidate) => candidate.id === userId);
    if (!userRecord) {
      throw new UnauthorizedError('Session invalide ou utilisateur introuvable.');
    }

    const userFolders = snapshot.libraryFolders.filter((folder) => folder.ownerId === userId);
    const rootFolder = userFolders.find((folder) => folder.isRoot);
    const defaultFolders = userFolders.filter((folder) => folder.defaultKey);
    const missingAnyDriveId =
      !userRecord.driveRootFolderId ||
      !rootFolder?.driveFolderId ||
      userFolders.some((folder) => !folder.driveFolderId);

    if (!missingAnyDriveId && rootFolder?.driveFolderId) {
      return {
        rootFolderId: rootFolder.id,
        rootDriveFolderId: rootFolder.driveFolderId,
      };
    }

    const existingSubfolderDriveIds: Partial<Record<DefaultDriveFolderKey, string>> = {};
    for (const folder of defaultFolders) {
      if (folder.defaultKey && folder.driveFolderId) {
        existingSubfolderDriveIds[folder.defaultKey] = folder.driveFolderId;
      }
    }

    const provisioned = await driveStorage.ensureUserWorkspace(
      userRecord.id,
      userRecord.driveRootFolderId ?? rootFolder?.driveFolderId ?? null,
      existingSubfolderDriveIds,
    );

    const customFolderIdsToCreate = userFolders.filter(
      (folder) => !folder.isRoot && !folder.defaultKey && !folder.driveFolderId,
    );
    const createdCustomDriveIds = new Map<string, string>();
    if (customFolderIdsToCreate.length > 0) {
      const folderById = new Map(userFolders.map((f) => [f.id, f]));
      const resolveDriveParent = (folderId: string | null): string => {
        if (!folderId || folderId === rootFolder?.id) return provisioned.rootFolderId;
        const created = createdCustomDriveIds.get(folderId);
        if (created) return created;
        const target = folderById.get(folderId);
        if (target?.defaultKey) return provisioned.subfolders[target.defaultKey];
        return target?.driveFolderId ?? provisioned.rootFolderId;
      };

      const remaining = [...customFolderIdsToCreate];
      let guard = 0;
      while (remaining.length > 0 && guard < customFolderIdsToCreate.length + 2) {
        guard += 1;
        for (let i = remaining.length - 1; i >= 0; i -= 1) {
          const candidate = remaining[i]!;
          const parentIsPending =
            candidate.parentId &&
            remaining.some((pending) => pending.id === candidate.parentId);
          if (!parentIsPending) {
            const parentDriveId = resolveDriveParent(candidate.parentId);
            const driveId = await driveStorage.createFolder(candidate.nom, parentDriveId);
            createdCustomDriveIds.set(candidate.id, driveId);
            remaining.splice(i, 1);
          }
        }
      }
    }

    return store.update((db) => {
      ensureDefaultLibraryFolders(db);
      const targetUser = db.users.find((candidate) => candidate.id === userId);
      if (!targetUser) {
        throw new UnauthorizedError('Session invalide ou utilisateur introuvable.');
      }
      targetUser.driveRootFolderId = provisioned.rootFolderId;

      const root = db.libraryFolders.find(
        (folder) => folder.ownerId === userId && folder.isRoot,
      );
      if (root) {
        root.driveFolderId = provisioned.rootFolderId;
      }

      for (const folder of db.libraryFolders) {
        if (folder.ownerId !== userId || folder.isRoot) continue;
        if (folder.defaultKey && !folder.driveFolderId) {
          folder.driveFolderId = provisioned.subfolders[folder.defaultKey];
        } else if (!folder.driveFolderId) {
          const createdDriveId = createdCustomDriveIds.get(folder.id);
          if (createdDriveId) {
            folder.driveFolderId = createdDriveId;
          }
        }
      }

      return {
        rootFolderId: root?.id ?? `folder-root-${userId}`,
        rootDriveFolderId: provisioned.rootFolderId,
      };
    });
  };

  return {
    ...deps,
    driveStorage,
    rng,
    demoMode,
    emailVerificationEnabled,
    processScheduledSessions,
    findUserOrThrow,
    createVerificationCode,
    verificationCodeMatches,
    assertUniqueCredentials,
    makePendingUser,
    ensureUserDriveWorkspace,
    ...user,
    ...community,
    ...sessions,
  };
}

