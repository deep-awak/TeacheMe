import crypto from 'node:crypto';
import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import { detectAllowedMimeAndExt } from '../storage/fileStorage.js';
import {
  ensureDefaultLibraryFolders,
  type DataStore,
  type StoredBulletin,
  type StoredResource,
  type StoredSession,
  type StoredUser,
  type StoredProfileBadge,
  type TeachMeDatabase,
} from '../store/jsonStore.js';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../errors.js';
import type {
  AccountStatus,
  BulletinAuditEntry,
  ClassCommunity,
  CommunityElection,
  CommunityGroupSummary,
  CommunityPost,
  DemoElectionSummary,
  DemoOverview,
  CreateCommunityCommentInput,
  CreateCommunityPostInput,
  CreateAdminPublicationInput,
  GlobalPublication,
  DelegateElection,
  BulletinSummary,
  Course,
  CreateBeneficiaryInput,
  CreateFeedbackInput,
  CreateEventProposalInput,
  CreateLibraryFolderInput,
  CreateSessionInput,
  DecryptedBulletin,
  EventProposal,
  DepositBulletinInput,
  LibraryResource,
  LibraryFolder,
  LoginInput,
  PublicUser,
  ProfileBadge,
  ProfileLearningData,
  RegisterInput,
  SchoolClass,
  SessionFeedback,
  StudySession,
  UpdateProfileInput,
  UserRole,
} from '../../../frontend/src/shared/schemas.js';
import { assignStudentToClassGroup, type StoredGlobalPublication } from '../store/jsonStore.js';

export type TeachMeServiceDeps = {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
  randomSource?: () => number;
  demoMode?: boolean;
};

const awardProfileBadge = (
  db: TeachMeDatabase,
  userId: string,
  badge: Omit<ProfileBadge, 'id' | 'earnedAt'>,
  earnedAt = new Date().toISOString(),
): void => {
  db.profileBadges ??= [];
  if (db.profileBadges.some((existing) => existing.userId === userId && existing.code === badge.code)) {
    return;
  }
  const awarded: StoredProfileBadge = {
    ...badge,
    id: `badge-${crypto.randomUUID()}`,
    userId,
    earnedAt,
  };
  db.profileBadges.push(awarded);
};

const parseBulletinSubjects = (raw: string): Array<{ name: string; score: number }> => {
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

const settleElectionIfExpired = (db: TeachMeDatabase, election: DelegateElection, now = Date.now()): void => {
  if (election.status !== 'OUVERTE' || Date.parse(election.closesAt) > now) return;

  const maximumVotes = Math.max(0, ...election.candidateIds.map((id) => election.voteCounts[id] ?? 0));
  const leaders = election.candidateIds.filter((id) => (election.voteCounts[id] ?? 0) === maximumVotes);
  if (leaders.length !== 1) {
    election.status = 'EGALITE';
    election.winnerId = null;
    return;
  }

  const winnerId = leaders[0];
  if (!winnerId) {
    election.status = 'EGALITE';
    return;
  }
  election.status = 'CLOTUREE';
  election.winnerId = winnerId;
  const group = db.classGroups.find((candidate) => candidate.id === election.groupId);
  if (group) group.delegateId = winnerId;
  const winner = db.users.find((candidate) => candidate.id === winnerId);
  if (winner) {
    awardProfileBadge(
      db,
      winnerId,
      {
        code: `delegate-${election.id}`,
        title: 'Délégué élu',
        description: 'Élu par son groupe lors du vote de délégué.',
        category: 'ELECTION',
      },
      new Date(now).toISOString(),
    );
  }
};

const SESSION_REGISTRATION_CUTOFF_MS = 5 * 60 * 1000;

const getSessionClassIds = (session: StoredSession): string[] =>
  session.classeIds?.length ? session.classeIds : [session.classeId];

const getSessionEnd = (session: StoredSession): number =>
  session.dateFin
    ? Date.parse(session.dateFin)
    : Date.parse(session.dateHeure) + session.dureeMinutes * 60_000;

const advanceSessionSchedule = (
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
    const pool = [...session.inscritsIds];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const current = pool[i];
      const swap = pool[j];
      if (current !== undefined && swap !== undefined) {
        pool[i] = swap;
        pool[j] = current;
      }
    }
    session.selectionnesIds = pool.slice(0, session.nbPlaces);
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

const toStudySession = (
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

const ensureClassCommunityStudent = (actor: StoredUser): void => {
  if (actor.role === 'SUPERADMIN' || !actor.classeId) {
    throw new ForbiddenError('Le fil de classe est réservé aux élèves rattachés à une classe.');
  }
};

const communityPerson = (db: TeachMeDatabase, userId: string) => {
  const person = db.users.find((candidate) => candidate.id === userId);
  if (!person) return null;
  const publicPerson = toPublicUser(person, db.classes);
  return { id: person.id, nomComplet: person.nomComplet, avatarId: publicPerson.avatarId };
};

const toGlobalPublication = (
  db: TeachMeDatabase,
  publication: StoredGlobalPublication,
  actorId: string,
  canSeeQuizResults = false,
): GlobalPublication | null => {
  const author = communityPerson(db, publication.authorId);
  if (!author) return null;
  const comments = publication.comments.flatMap((comment) => {
    const commentAuthor = communityPerson(db, comment.authorId);
    return commentAuthor
      ? [{ id: comment.id, author: commentAuthor, content: comment.content, createdAt: comment.createdAt }]
      : [];
  });
  const quizResponse = publication.quizResponses.find((response) => response.userId === actorId);
  const quiz = publication.quizOptions
    ? {
        options: publication.quizOptions,
        responseCount: publication.quizResponses.length,
        ...(quizResponse ? { myAnswerIndex: quizResponse.optionIndex } : {}),
        ...(canSeeQuizResults || quizResponse
          ? {
              correctAnswerIndex: publication.quizCorrectIndex ?? undefined,
              responseCounts: publication.quizOptions.map(
                (_, index) =>
                  publication.quizResponses.filter((response) => response.optionIndex === index).length,
              ),
            }
          : {}),
      }
    : undefined;

  return {
    id: publication.id,
    type: publication.type,
    titre: publication.titre,
    contenu: publication.contenu,
    author,
    createdAt: publication.createdAt,
    imageKey: publication.imageKey,
    videoId: publication.videoId,
    eventStartsAt: publication.eventStartsAt,
    eventFormat: publication.eventFormat,
    eventLieu: publication.eventLieu,
    eventPeriod: publication.eventPeriod,
    likeCount: publication.likedByIds.length,
    likedByMe: publication.likedByIds.includes(actorId),
    comments,
    ...(publication.type === 'EVENEMENT'
      ? {
          eventParticipantCount: publication.eventParticipantIds?.length ?? 0,
          isRegisteredForEvent: publication.eventParticipantIds?.includes(actorId) ?? false,
        }
      : {}),
    ...(quiz ? { quiz } : {}),
  };
};

function toPublicUser(user: StoredUser, classes: SchoolClass[]): PublicUser {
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
  };
}

function assertValidatedAccount(user: StoredUser): void {
  if (user.statut === 'EN_ATTENTE') {
    throw new ForbiddenError('Compte en attente de validation par la responsable de l’ONG.');
  }
  if (user.statut === 'SUSPENDU') {
    throw new ForbiddenError('Ce compte est actuellement suspendu.');
  }
}

export function createTeachMeService(deps: TeachMeServiceDeps) {
  const { store, hasher, encryption, fileStorage } = deps;
  const rng = deps.randomSource ?? Math.random;
  const demoMode = deps.demoMode ?? false;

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

  return {
    async listClasses(): Promise<SchoolClass[]> {
      const db = await store.read();
      return db.classes;
    },

    async getUserById(userId: string): Promise<PublicUser | null> {
      const db = await store.read();
      const user = db.users.find((u) => u.id === userId);
      if (!user) return null;
      return toPublicUser(user, db.classes);
    },

    async register(
      input: RegisterInput,
    ): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      const now = new Date().toISOString();
      const user: StoredUser = {
        id: `usr-${crypto.randomUUID()}`,
        identifiant: input.identifiant.trim().toLowerCase(),
        emailFoyer: input.emailFoyer.trim().toLowerCase(),
        nomComplet: input.nomComplet.trim(),
        passwordHash,
        role: 'ETUDIANT_EXTERNE',
        statut: 'VALIDE',
        classeId: input.classeId,
        bio: '',
        createdAt: now,
        emailVerifiedAt: null,
        emailVerificationTokenHash: null,
        emailVerificationExpiresAt: null,
        requiresPasswordSetup: false,
        requiresEmailVerification: false,
      };
      return store.update((db) => {
        const existingByIdentifiant = db.users.find(
          (candidate) => candidate.identifiant.toLowerCase() === user.identifiant,
        );
        const existingByEmail = db.users.find(
          (candidate) => candidate.emailFoyer.trim().toLowerCase() === user.emailFoyer,
        );
        const canCompletePendingRegistration =
          existingByIdentifiant &&
          existingByEmail?.id === existingByIdentifiant.id &&
          existingByIdentifiant.role === 'ETUDIANT_EXTERNE' &&
          existingByIdentifiant.statut === 'EN_ATTENTE' &&
          !existingByIdentifiant.emailVerifiedAt &&
          existingByIdentifiant.requiresPasswordSetup;

        if ((existingByIdentifiant || existingByEmail) && !canCompletePendingRegistration) {
          assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        }

        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }

        if (canCompletePendingRegistration) {
          existingByIdentifiant.nomComplet = user.nomComplet;
          existingByIdentifiant.passwordHash = user.passwordHash;
          existingByIdentifiant.classeId = user.classeId;
          existingByIdentifiant.statut = 'VALIDE';
          existingByIdentifiant.emailVerificationTokenHash = null;
          existingByIdentifiant.emailVerificationExpiresAt = null;
          existingByIdentifiant.requiresPasswordSetup = false;
          existingByIdentifiant.requiresEmailVerification = false;
          assignStudentToClassGroup(db, existingByIdentifiant);
          return toPublicUser(existingByIdentifiant, db.classes);
        }

        db.users.push(user);
        assignStudentToClassGroup(db, user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
    },

    async bootstrapSuperadmin(input: {
      identifiant: string;
      emailFoyer: string;
      nomComplet: string;
      password: string;
    }): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      return store.update((db) => {
        if (db.users.length > 0) {
          throw new ConflictError('Le compte superadmin initial existe déjà.');
        }
        const identifiant = input.identifiant.trim().toLowerCase();
        const emailFoyer = input.emailFoyer.trim().toLowerCase();
        assertUniqueCredentials(db, identifiant, emailFoyer);
        const now = new Date().toISOString();
        const user: StoredUser = {
          id: `usr-${crypto.randomUUID()}`,
          identifiant,
          emailFoyer,
          nomComplet: input.nomComplet.trim(),
          passwordHash,
          role: 'SUPERADMIN',
          statut: 'VALIDE',
          classeId: null,
          bio: '',
          createdAt: now,
          emailVerifiedAt: now,
          emailVerificationTokenHash: null,
          emailVerificationExpiresAt: null,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return toPublicUser(user, db.classes);
      });
    },

    async createBeneficiary(
      actorId: string,
      input: CreateBeneficiaryInput,
    ): Promise<{ user: PublicUser; verificationToken: string }> {
      const { user, token } = await makePendingUser(input, 'ETUDIANT_BENEFICIAIRE');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer un compte bénéficiaire.');
        }
        assertUniqueCredentials(db, user.identifiant, user.emailFoyer);
        const cls = db.classes.find((c) => c.id === user.classeId);
        if (!cls) throw new ValidationError('La classe sélectionnée n’existe pas.');
        db.users.push(user);
        ensureDefaultLibraryFolders(db);
        return { user: toPublicUser(user, db.classes), verificationToken: token };
      });
    },

    async verifyEmail(token: string, newPassword: string): Promise<PublicUser> {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      const passwordHash = await hasher.hash(newPassword);
      return store.update((db) => {
        const user = db.users.find((candidate) => candidate.emailVerificationTokenHash === tokenHash);
        const expiresAt = user?.emailVerificationExpiresAt
          ? Date.parse(user.emailVerificationExpiresAt)
          : Number.NaN;
        if (
          !user ||
          !Number.isFinite(expiresAt) ||
          expiresAt <= Date.now()
        ) {
          throw new ValidationError('Ce lien de vérification est invalide ou expiré.');
        }
        user.passwordHash = passwordHash;
        user.emailVerifiedAt = new Date().toISOString();
        user.emailVerificationTokenHash = null;
        user.emailVerificationExpiresAt = null;
        user.requiresPasswordSetup = false;
        user.requiresEmailVerification = false;
        if (user.statut !== 'SUSPENDU') user.statut = 'VALIDE';
        return toPublicUser(user, db.classes);
      });
    },

    async prepareVerificationResend(
      email: string,
    ): Promise<{ email: string; name: string; token: string } | null> {
      const normalizedEmail = email.trim().toLowerCase();
      const token = createVerificationToken();
      return store.update((db) => {
        const user = db.users.find((candidate) => candidate.emailFoyer.toLowerCase() === normalizedEmail);
        if (!user || user.emailVerifiedAt || user.requiresEmailVerification === false) return null;
        user.emailVerificationTokenHash = token.tokenHash;
        user.emailVerificationExpiresAt = token.expiresAt;
        return { email: user.emailFoyer, name: user.nomComplet, token: token.token };
      });
    },

    async login(input: LoginInput): Promise<PublicUser> {
      const db = await store.read();
      const user = db.users.find(
        (u) => u.identifiant.toLowerCase() === input.identifiant.trim().toLowerCase(),
      );
      if (!user) {
        throw new UnauthorizedError('Identifiant ou mot de passe incorrect.');
      }
      const valid = await hasher.verify(input.password, user.passwordHash);
      if (!valid) {
        throw new UnauthorizedError('Identifiant ou mot de passe incorrect.');
      }
      if (user.requiresPasswordSetup ||
        (user.requiresEmailVerification !== false && !user.emailVerifiedAt)) {
        throw new ForbiddenError('Vérifiez votre adresse email avant de vous connecter.');
      }
      assertValidatedAccount(user);
      return toPublicUser(user, db.classes);
    },

    async updateProfile(userId: string, input: UpdateProfileInput): Promise<PublicUser> {
      return store.update((db) => {
        const user = findUserOrThrow(db, userId);
        if (user.classeId !== input.classeId && db.classGroups.some((group) => group.memberIds.includes(user.id))) {
          throw new ConflictError('La classe ne peut plus être modifiée après l’affectation à un groupe.');
        }
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls && user.role !== 'SUPERADMIN') {
          throw new ValidationError('Classe introuvable.');
        }
        user.nomComplet = input.nomComplet;
        if (cls) user.classeId = cls.id;
        if (typeof input.bio === 'string') user.bio = input.bio;
        if (input.avatarId !== undefined) user.avatarId = input.avatarId;
        assignStudentToClassGroup(db, user);
        return toPublicUser(user, db.classes);
      });
    },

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

    async getClassCommunity(actorId: string): Promise<ClassCommunity> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const classe = db.classes.find((candidate) => candidate.id === actor.classeId);
        if (!classe) throw new ValidationError('Classe introuvable pour ce compte.');

        for (const election of db.delegateElections) settleElectionIfExpired(db, election);

        const groups = db.classGroups
          .filter((group) => group.classeId === classe.id)
          .sort((left, right) => left.ordinal - right.ordinal);
        const groupIds = new Set(groups.map((group) => group.id));
        const groupSummaries: CommunityGroupSummary[] = groups.map((group) => ({
          id: group.id,
          classeId: classe.id,
          classeNom: classe.nom,
          ordinal: group.ordinal,
          memberCount: group.memberIds.length,
          isMyGroup: group.memberIds.includes(actor.id),
          delegate: group.delegateId ? communityPerson(db, group.delegateId) : null,
        }));

        const posts: CommunityPost[] = db.communityPosts
          .filter((post) => groupIds.has(post.groupId))
          .flatMap((post) => {
            const group = groups.find((candidate) => candidate.id === post.groupId);
            const author = communityPerson(db, post.authorId);
            if (!group || !author) return [];
            return [{
              id: post.id,
              groupId: post.groupId,
              groupOrdinal: group.ordinal,
              author,
              content: post.content,
              likeCount: post.likedByIds.length,
              likedByMe: post.likedByIds.includes(actor.id),
              comments: post.comments.flatMap((comment) => {
                const commentAuthor = communityPerson(db, comment.authorId);
                return commentAuthor
                  ? [{
                      id: comment.id,
                      author: commentAuthor,
                      content: comment.content,
                      createdAt: comment.createdAt,
                    }]
                  : [];
              }),
              createdAt: post.createdAt,
            }];
          })
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

        const elections: CommunityElection[] = db.delegateElections
          .filter((election) => groupIds.has(election.groupId))
          .flatMap((election) => {
            const group = groups.find((candidate) => candidate.id === election.groupId);
            if (!group) return [];
            const result: CommunityElection = {
              id: election.id,
              groupId: group.id,
              groupOrdinal: group.ordinal,
              startedAt: election.startedAt,
              closesAt: election.closesAt,
              status: election.status,
              candidates: election.candidateIds.flatMap((candidateId) => {
                const candidate = communityPerson(db, candidateId);
                return candidate ? [candidate] : [];
              }),
              hasVoted: election.votedUserIds.includes(actor.id),
              winner: election.winnerId ? communityPerson(db, election.winnerId) : null,
            };
            if (election.status !== 'OUVERTE') result.voteCounts = election.voteCounts;
            return [result];
          })
          .sort((left, right) => right.startedAt.localeCompare(left.startedAt));

        const globalPublications = db.globalPublications
          .map((publication) => toGlobalPublication(db, publication, actor.id))
          .filter((publication): publication is GlobalPublication => publication !== null)
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

        return {
          classeNom: classe.nom,
          currentGroupId: groups.find((group) => group.memberIds.includes(actor.id))?.id ?? null,
          groups: groupSummaries,
          posts,
          globalPublications,
          elections,
        };
      });
    },

    async createCommunityPost(actorId: string, groupId: string, input: CreateCommunityPostInput): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const group = db.classGroups.find(
          (candidate) => candidate.id === groupId && candidate.classeId === actor.classeId,
        );
        if (!group) throw new NotFoundError('Groupe de classe introuvable.');
        if (group.delegateId !== actor.id) {
          throw new ForbiddenError('Seul le délégué élu de ce groupe peut publier dans le fil.');
        }

        db.communityPosts.unshift({
          id: `post-${crypto.randomUUID()}`,
          groupId: group.id,
          authorId: actor.id,
          content: input.content,
          likedByIds: [],
          comments: [],
          createdAt: new Date().toISOString(),
        });
      });
    },

    async createCommunityComment(actorId: string, postId: string, input: CreateCommunityCommentInput): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const globalPublication = db.globalPublications.find((candidate) => candidate.id === postId);
        if (globalPublication) {
          globalPublication.comments.push({
            id: `comment-${crypto.randomUUID()}`,
            authorId: actor.id,
            content: input.content,
            createdAt: new Date().toISOString(),
          });
          return;
        }
        const post = db.communityPosts.find((candidate) => candidate.id === postId);
        const group = post && db.classGroups.find((candidate) => candidate.id === post.groupId);
        if (!post || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Publication de cette classe introuvable.');
        }
        post.comments.push({
          id: `comment-${crypto.randomUUID()}`,
          authorId: actor.id,
          content: input.content,
          createdAt: new Date().toISOString(),
        });
      });
    },

    async toggleCommunityPostLike(actorId: string, postId: string): Promise<boolean> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const globalPublication = db.globalPublications.find((candidate) => candidate.id === postId);
        if (globalPublication) {
          const likeIndex = globalPublication.likedByIds.indexOf(actor.id);
          if (likeIndex >= 0) {
            globalPublication.likedByIds.splice(likeIndex, 1);
            return false;
          }
          globalPublication.likedByIds.push(actor.id);
          return true;
        }
        const post = db.communityPosts.find((candidate) => candidate.id === postId);
        const group = post && db.classGroups.find((candidate) => candidate.id === post.groupId);
        if (!post || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Publication de cette classe introuvable.');
        }
        const likeIndex = post.likedByIds.indexOf(actor.id);
        if (likeIndex >= 0) {
          post.likedByIds.splice(likeIndex, 1);
          return false;
        }
        post.likedByIds.push(actor.id);
        return true;
      });
    },

    async answerGlobalQuiz(
      actorId: string,
      publicationId: string,
      optionIndex: number,
    ): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const publication = db.globalPublications.find(
          (candidate) =>
            candidate.id === publicationId &&
            (candidate.type === 'QUIZ' || candidate.type === 'CONCOURS'),
        );
        if (!publication?.quizOptions) throw new NotFoundError('Quiz introuvable.');
        if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= publication.quizOptions.length) {
          throw new ValidationError('La réponse sélectionnée est invalide.');
        }
        if (publication.quizResponses.some((response) => response.userId === actor.id)) {
          throw new ConflictError('Votre réponse à ce quiz a déjà été enregistrée.');
        }
        const response = {
          userId: actor.id,
          optionIndex,
          answeredAt: new Date().toISOString(),
        };
        publication.quizResponses.push(response);
        const isCorrect = optionIndex === publication.quizCorrectIndex;
        if (isCorrect && publication.type === 'QUIZ') {
          awardProfileBadge(db, actor.id, {
            code: 'quiz-first-correct',
            title: 'Premier quiz réussi',
            description: 'Vous avez répondu correctement à un quiz.',
            category: 'QUIZ',
          }, response.answeredAt);
        }
        if (isCorrect && publication.type === 'CONCOURS') {
          const firstCorrect = publication.quizResponses.find(
            (candidate) => candidate.optionIndex === publication.quizCorrectIndex,
          );
          if (firstCorrect?.userId === actor.id) {
            awardProfileBadge(db, actor.id, {
              code: `contest-winner-${publication.id}`,
              title: 'Lauréat du concours',
              description: `Première bonne réponse au concours « ${publication.titre} ».`,
              category: 'CONCOURS',
            }, response.answeredAt);
          }
        }
        const result = toGlobalPublication(db, publication, actor.id);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },

    async participateInEvent(actorId: string, publicationId: string): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const publication = db.globalPublications.find(
          (candidate) => candidate.id === publicationId && candidate.type === 'EVENEMENT',
        );
        if (!publication) throw new NotFoundError('Événement introuvable.');
        publication.eventParticipantIds ??= [];
        if (!publication.eventParticipantIds.includes(actor.id)) {
          publication.eventParticipantIds.push(actor.id);
          awardProfileBadge(db, actor.id, {
            code: `event-registration-${publication.id}`,
            title: 'Inscrit à une rencontre',
            description: `Inscription à l’événement « ${publication.titre} ».`,
            category: 'EVENEMENT',
          });
        }
        const result = toGlobalPublication(db, publication, actor.id);
        if (!result) throw new NotFoundError('Événement introuvable.');
        return result;
      });
    },

    async castDelegateVote(
      actorId: string,
      electionId: string,
      candidateId: string,
    ): Promise<{ accepted: boolean; status: DelegateElection['status'] }> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        ensureClassCommunityStudent(actor);
        const election = db.delegateElections.find((candidate) => candidate.id === electionId);
        const group = election && db.classGroups.find((candidate) => candidate.id === election.groupId);
        if (!election || !group || group.classeId !== actor.classeId) {
          throw new NotFoundError('Scrutin de cette classe introuvable.');
        }
        settleElectionIfExpired(db, election);
        if (election.status !== 'OUVERTE') return { accepted: false, status: election.status };
        if (!group.memberIds.includes(actor.id)) {
          throw new ForbiddenError('Seuls les membres de ce groupe peuvent voter à cette élection.');
        }
        if (!election.candidateIds.includes(candidateId)) {
          throw new ValidationError('Ce candidat ne figure pas sur le bulletin.');
        }
        if (election.votedUserIds.includes(actor.id)) {
          throw new ConflictError('Votre bulletin a déjà été enregistré.');
        }

        election.votedUserIds.push(actor.id);
        election.voteCounts[candidateId] = (election.voteCounts[candidateId] ?? 0) + 1;
        return { accepted: true, status: election.status };
      });
    },

    async listUsersForAdmin(actorId: string): Promise<PublicUser[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.users.map((u) => toPublicUser(u, db.classes));
    },

    async createEventProposal(input: CreateEventProposalInput): Promise<EventProposal> {
      return store.update((db) => {
        const proposal: EventProposal = {
          ...input,
          id: `event-proposal-${crypto.randomUUID()}`,
          createdAt: new Date().toISOString(),
        };
        db.eventProposals.unshift(proposal);
        return proposal;
      });
    },

    async listEventProposals(actorId: string): Promise<EventProposal[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.eventProposals.slice(0, 100);
    },

    async createAdminPublication(
      actorId: string,
      input: CreateAdminPublicationInput,
    ): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Réservé au superadmin de l’ONG.');
        }
        const publication: StoredGlobalPublication = {
          id: `publication-${crypto.randomUUID()}`,
          authorId: actor.id,
          type: input.type,
          titre: input.titre,
          contenu: input.contenu,
          createdAt: new Date().toISOString(),
          imageKey: input.imageKey,
          videoId: input.videoId,
          eventStartsAt: input.eventStartsAt ?? null,
          eventFormat: input.eventFormat ?? null,
          eventLieu: input.eventLieu ?? null,
          quizOptions: input.type === 'QUIZ' || input.type === 'CONCOURS' ? input.quizOptions : undefined,
          quizCorrectIndex: input.type === 'QUIZ' || input.type === 'CONCOURS' ? input.quizCorrectIndex : null,
          quizResponses: [],
          eventParticipantIds: [],
          likedByIds: [],
          comments: [],
        };
        db.globalPublications.unshift(publication);
        const result = toGlobalPublication(db, publication, actor.id, true);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },

    async listAdminPublications(actorId: string): Promise<GlobalPublication[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Réservé au superadmin de l’ONG.');
      }
      return db.globalPublications
        .map((publication) => toGlobalPublication(db, publication, actor.id, true))
        .filter((publication): publication is GlobalPublication => publication !== null);
    },

    async publishEventProposal(actorId: string, proposalId: string): Promise<GlobalPublication> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Réservé au superadmin de l’ONG.');
        }
        const proposal = db.eventProposals.find((candidate) => candidate.id === proposalId);
        if (!proposal) throw new NotFoundError('Proposition d’événement introuvable.');
        if (proposal.publishedPublicationId) {
          throw new ConflictError('Cette proposition a déjà été publiée.');
        }
        const publication: StoredGlobalPublication = {
          id: `publication-${crypto.randomUUID()}`,
          authorId: actor.id,
          type: 'EVENEMENT',
          titre: proposal.titre,
          contenu: proposal.description,
          createdAt: new Date().toISOString(),
          eventFormat: proposal.format,
          eventLieu: proposal.lieu ?? null,
          eventPeriod: proposal.periodeSouhaitee,
          quizResponses: [],
          likedByIds: [],
          comments: [],
        };
        db.globalPublications.unshift(publication);
        proposal.publishedAt = publication.createdAt;
        proposal.publishedPublicationId = publication.id;
        const result = toGlobalPublication(db, publication, actor.id, true);
        if (!result) throw new NotFoundError('Publication introuvable.');
        return result;
      });
    },

    async setAccountStatus(actorId: string, targetUserId: string, statut: AccountStatus): Promise<PublicUser> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut valider ou suspendre un compte.');
        }
        const target = db.users.find((u) => u.id === targetUserId);
        if (!target) throw new NotFoundError('Utilisateur introuvable.');
        if (target.role === 'SUPERADMIN') {
          throw new ValidationError('Impossible de modifier le statut du superadmin.');
        }
        target.statut = statut;
        if (statut === 'VALIDE') assignStudentToClassGroup(db, target);
        return toPublicUser(target, db.classes);
      });
    },

    async createClass(actorId: string, nom: string, niveau: string): Promise<SchoolClass> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer une classe.');
        }
        if (db.classes.some(
          (schoolClass) =>
            schoolClass.nom.trim().toLocaleLowerCase('fr') === nom.trim().toLocaleLowerCase('fr') &&
            schoolClass.niveau.trim().toLocaleLowerCase('fr') === niveau.trim().toLocaleLowerCase('fr'),
        )) {
          throw new ConflictError('Cette classe existe déjà pour ce niveau.');
        }
        const cls: SchoolClass = {
          id: `cls-${crypto.randomUUID().slice(0, 8)}`,
          nom,
          niveau,
          createdAt: new Date().toISOString(),
        };
        db.classes.push(cls);
        return cls;
      });
    },

    async listPublicCourses(): Promise<Course[]> {
      const db = await store.read();
      return db.courses
        .filter((course) => course.isPublic === true)
        .map((course) => ({
          ...course,
          auteurNom: 'Équipe TeachMe',
          classeNom: db.classes.find((schoolClass) => schoolClass.id === course.classeId)?.nom ?? 'Classe',
        }));
    },

    async listCourses(actorId: string, filterClassId?: string): Promise<Course[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const visible = db.courses.filter((c) => {
        if (actor.role === 'SUPERADMIN') {
          return filterClassId ? c.classeId === filterClassId : true;
        }
        return c.classeId === actor.classeId;
      });

      return visible.map((c) => ({
        ...c,
        classeNom: db.classes.find((cls) => cls.id === c.classeId)?.nom ?? 'Classe',
      }));
    },

    async createCourse(
      actorId: string,
      input: {
        titre: string;
        matiere: string;
        classeId: string;
        description: string;
        isPublic: boolean;
        videoId?: string;
        videoCredit?: string;
        illustration?: Course['illustration'];
      },
    ): Promise<Course> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        if (input.isPublic && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut publier un cours dans l’espace public.');
        }
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls) throw new ValidationError('Classe introuvable.');

        const course: Course = {
          id: `crs-${crypto.randomUUID().slice(0, 8)}`,
          titre: input.titre,
          matiere: input.matiere,
          classeId: cls.id,
          classeNom: cls.nom,
          description: input.description,
          auteurNom: actor.nomComplet,
          createdAt: new Date().toISOString(),
          isPublic: input.isPublic,
          videoId: input.videoId,
          videoCredit: input.videoCredit,
          illustration: input.illustration,
        };
        db.courses.push(course);
        return course;
      });
    },

    async listResources(actorId: string): Promise<{
      folders: LibraryFolder[];
      owned: LibraryResource[];
      sharedWithMe: LibraryResource[];
    }> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const mapResource = (r: StoredResource): LibraryResource => {
        const owner = db.users.find((u) => u.id === r.ownerId);
        const sharedIdents = r.sharedWithIds
          .map((uid) => db.users.find((u) => u.id === uid)?.identifiant)
          .filter((v): v is string => Boolean(v));
        return {
          id: r.id,
          titre: r.titre,
          matiere: r.matiere,
          type: r.type,
          fileName: r.fileName,
          mimeType: r.mimeType,
          sizeBytes: r.sizeBytes,
          ownerId: r.ownerId,
          ownerNom: owner?.nomComplet ?? 'Étudiant',
          sharedWithIds: r.sharedWithIds,
          sharedWithIdentifiants: sharedIdents,
          folderId: r.folderId ?? null,
          courseId: r.courseId,
          createdAt: r.createdAt,
        };
      };

      return {
        folders: db.libraryFolders.filter((folder) => folder.ownerId === actor.id),
        owned: db.resources.filter((r) => r.ownerId === actor.id).map(mapResource),
        sharedWithMe: db.resources
          .filter((r) => r.ownerId !== actor.id && r.sharedWithIds.includes(actor.id))
          .map(mapResource),
      };
    },

    async createLibraryFolder(actorId: string, input: CreateLibraryFolderInput): Promise<LibraryFolder> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const normalizedName = input.nom.trim().toLocaleLowerCase('fr');
        if (db.libraryFolders.some(
          (folder) =>
            folder.ownerId === actor.id &&
            folder.nom.trim().toLocaleLowerCase('fr') === normalizedName,
        )) {
          throw new ConflictError('Un dossier porte déjà ce nom dans votre bibliothèque.');
        }

        const folder: LibraryFolder = {
          id: `folder-${crypto.randomUUID()}`,
          ownerId: actor.id,
          nom: input.nom.trim(),
          isDefault: false,
          createdAt: new Date().toISOString(),
        };
        db.libraryFolders.push(folder);
        return folder;
      });
    },

    async uploadResource(
      actorId: string,
      payload: {
        titre: string;
        matiere: string;
        courseId: string | null;
        folderId: string | null;
        originalName: string;
        mimeType: string;
        buffer: Buffer;
      },
    ): Promise<LibraryResource> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);
      if (payload.folderId && !dbRead.libraryFolders.some(
        (folder) => folder.id === payload.folderId && folder.ownerId === actorId,
      )) {
        throw new NotFoundError('Dossier introuvable dans votre bibliothèque.');
      }

      const detected = detectAllowedMimeAndExt(payload.buffer, payload.mimeType, payload.originalName);
      if (!detected.valid) {
        throw new ValidationError('Format non autorisé. Formats acceptés : PDF, Office (.docx, .pptx, .xlsx), Vidéo (.mp4, .webm) ou note texte (.txt, .md).');
      }

      const storageKey = await fileStorage.put(payload.buffer, detected.ext);

      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        const res: StoredResource = {
          id: `res-${crypto.randomUUID().slice(0, 8)}`,
          titre: payload.titre,
          matiere: payload.matiere,
          type: detected.resourceType,
          fileName: payload.originalName,
          mimeType: detected.normalizedMime,
          sizeBytes: payload.buffer.byteLength,
          ownerId: actor.id,
          sharedWithIds: [],
          folderId: payload.folderId,
          courseId: payload.courseId,
          storageKey,
          createdAt: new Date().toISOString(),
        };
        db.resources.unshift(res);
        return {
          ...res,
          ownerNom: actor.nomComplet,
          sharedWithIdentifiants: [],
          folderId: res.folderId,
        };
      });
    },

    async moveResourceToFolder(actorId: string, resourceId: string, folderId: string | null): Promise<void> {
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const resource = db.resources.find((candidate) => candidate.id === resourceId);
        if (!resource) throw new NotFoundError('Ressource introuvable.');
        if (resource.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut déplacer cette ressource.');
        }
        if (folderId && !db.libraryFolders.some(
          (folder) => folder.id === folderId && folder.ownerId === actor.id,
        )) {
          throw new NotFoundError('Dossier introuvable dans votre bibliothèque.');
        }
        resource.folderId = folderId;
      });
    },

    async shareResource(actorId: string, resourceId: string, destinataireIdentifiant: string): Promise<LibraryResource> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const res = db.resources.find((r) => r.id === resourceId);
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id) {
          throw new ForbiddenError('Seul le propriétaire peut partager cette ressource.');
        }

        const recipient = db.users.find(
          (u) => u.identifiant.toLowerCase() === destinataireIdentifiant.trim().toLowerCase(),
        );
        if (!recipient) throw new NotFoundError('Aucun étudiant trouvé avec cet identifiant.');
        if (recipient.id === actor.id) throw new ValidationError('Vous êtes déjà propriétaire de cette ressource.');

        if (!res.sharedWithIds.includes(recipient.id)) {
          res.sharedWithIds.push(recipient.id);
        }

        return {
          ...res,
          ownerNom: actor.nomComplet,
          sharedWithIdentifiants: res.sharedWithIds
            .map((uid) => db.users.find((u) => u.id === uid)?.identifiant)
            .filter((v): v is string => Boolean(v)),
        };
      });
    },

    async downloadResource(actorId: string, resourceId: string): Promise<{ fileName: string; mimeType: string; buffer: Buffer }> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const res = db.resources.find((r) => r.id === resourceId);
      if (!res) throw new NotFoundError('Ressource introuvable.');

      const allowed = res.ownerId === actor.id || res.sharedWithIds.includes(actor.id) || actor.role === 'SUPERADMIN';
      if (!allowed) {
        throw new ForbiddenError('Cette ressource appartient à une bibliothèque privée.');
      }

      const buffer = await fileStorage.getBuffer(res.storageKey);
      return { fileName: res.fileName, mimeType: res.mimeType, buffer };
    },

    async deleteResource(actorId: string, resourceId: string): Promise<void> {
      let keyToDelete: string | null = null;
      await store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const idx = db.resources.findIndex((r) => r.id === resourceId);
        if (idx === -1) throw new NotFoundError('Ressource introuvable.');
        const res = db.resources[idx];
        if (!res) throw new NotFoundError('Ressource introuvable.');
        if (res.ownerId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Vous ne pouvez supprimer que vos propres fichiers.');
        }
        keyToDelete = res.storageKey;
        db.resources.splice(idx, 1);
      });
      if (keyToDelete) {
        await fileStorage.delete(keyToDelete);
      }
    },

    processScheduledSessions,

    async listSessions(actorId: string): Promise<StudySession[]> {
      await processScheduledSessions();
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
      const now = Date.now();

      return db.sessions.map((session) => {
        const feedbacks = db.feedbacks.filter((feedback) => feedback.sessionId === session.id);
        const averageRating =
          feedbacks.length > 0
            ? Number((feedbacks.reduce((sum, feedback) => sum + feedback.note, 0) / feedbacks.length).toFixed(1))
            : null;
        return {
          ...toStudySession(db, session, actor, now),
          feedbackCount: feedbacks.length,
          averageRating,
        };
      });
    },

    async createSession(actorId: string, input: CreateSessionInput): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const now = Date.now();
        const start = Date.parse(input.dateHeure);
        const end = Date.parse(input.dateFin);
        if (start < now + SESSION_REGISTRATION_CUTOFF_MS) {
          throw new ValidationError('La session doit être planifiée au moins 5 minutes à l’avance.');
        }
        if (
          !Number.isFinite(start) ||
          !Number.isFinite(end) ||
          !Number.isInteger((end - start) / 60_000) ||
          end - start < 15 * 60_000 ||
          end - start > 180 * 60_000
        ) {
          throw new ValidationError('La date de fin doit être comprise entre 15 et 180 minutes après le début.');
        }
        const targetClasses = input.classeIds.map((classId) =>
          db.classes.find((schoolClass) => schoolClass.id === classId),
        );
        if (targetClasses.some((schoolClass) => !schoolClass)) {
          throw new ValidationError('Une des classes ciblées est introuvable.');
        }
        const firstClass = targetClasses[0];
        if (!firstClass) throw new ValidationError('Veuillez choisir au moins une classe cible.');

        const session: StoredSession = {
          id: `ses-${crypto.randomUUID().slice(0, 8)}`,
          animateurId: actor.id,
          classeId: firstClass.id,
          classeIds: input.classeIds,
          matiere: input.matiere,
          theme: input.theme,
          dateHeure: input.dateHeure,
          dateFin: input.dateFin,
          dureeMinutes: (end - start) / 60_000,
          nbPlaces: input.nbPlaces,
          statut: 'OUVERTE',
          inscritsIds: [],
          selectionnesIds: [],
          createdAt: new Date().toISOString(),
        };
        db.sessions.unshift(session);
        return {
          ...toStudySession(db, session, actor, now),
          feedbackCount: 0,
          averageRating: null,
        };
      });
    },

    async registerForSession(actorId: string, sessionId: string): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        const now = Date.now();
        advanceSessionSchedule(ses, now, rng);
        if (ses.animateurId === actor.id) {
          throw new ValidationError('Vous êtes déjà l’animateur de cette session.');
        }
        if (!actor.classeId || !getSessionClassIds(ses).includes(actor.classeId)) {
          throw new ForbiddenError('Cette session est réservée aux classes ciblées par son animateur.');
        }
        if (ses.statut !== 'OUVERTE') {
          throw new ValidationError('Les inscriptions sont closes 5 minutes avant le début.');
        }
        if (!ses.inscritsIds.includes(actor.id)) {
          ses.inscritsIds.push(actor.id);
        }
        return toStudySession(db, ses, actor, now);
      });
    },

    async drawParticipants(actorId: string, sessionId: string): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul l’animateur ou le superadmin peut lancer le tirage au sort.');
        }
        const now = Date.now();
        advanceSessionSchedule(ses, now, rng);
        if (ses.statut === 'OUVERTE') {
          throw new ValidationError('Le tirage au sort est effectué automatiquement 5 minutes avant le début.');
        }
        return toStudySession(db, ses, actor, now);
      });
    },

    async getDemoOverview(actorId: string): Promise<DemoOverview> {
      const snapshot = await store.read();
      const actor = findUserOrThrow(snapshot, actorId);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
      }
      if (!demoMode) return { enabled: false, sessions: [], elections: [] };

      return store.update((db) => {
        const now = Date.now();
        for (const election of db.delegateElections) settleElectionIfExpired(db, election, now);
        const admin = findUserOrThrow(db, actorId);
        const sessions = [...db.sessions]
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
          .map((session) => toStudySession(db, session, admin, now));
        const elections: DemoElectionSummary[] = db.classGroups.flatMap((group) => {
          if (!group.electionId) return [];
          const election = db.delegateElections.find((item) => item.id === group.electionId);
          if (!election) return [];
          const schoolClass = db.classes.find((candidate) => candidate.id === group.classeId);
          const winner = election.winnerId
            ? db.users.find((candidate) => candidate.id === election.winnerId)?.nomComplet ?? null
            : null;
          return [{
            id: election.id,
            className: schoolClass?.nom ?? 'Classe',
            groupOrdinal: group.ordinal,
            memberCount: group.memberIds.length,
            status: election.status,
            closesAt: election.closesAt,
            winnerName: winner,
          }];
        });
        return { enabled: true, sessions, elections };
      });
    },

    async launchDemoSession(actorId: string, sessionId: string): Promise<StudySession> {
      if (!demoMode) throw new ForbiddenError('Les commandes de démonstration sont désactivées.');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
        }
        assertValidatedAccount(actor);
        const session = db.sessions.find((candidate) => candidate.id === sessionId);
        if (!session) throw new NotFoundError('Session introuvable.');
        if (session.statut === 'ANNULEE' || session.statut === 'TERMINEE') {
          throw new ValidationError('Cette session ne peut pas être lancée en mode démonstration.');
        }
        const pool = [...new Set(session.inscritsIds)];
        if (pool.length === 0) {
          throw new ValidationError('Aucun élève inscrit : faites inscrire des élèves avant le tirage.');
        }
        for (let index = pool.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(rng() * (index + 1));
          const current = pool[index];
          const swap = pool[swapIndex];
          if (current !== undefined && swap !== undefined) {
            pool[index] = swap;
            pool[swapIndex] = current;
          }
        }
        const now = Date.now();
        session.selectionnesIds = pool.slice(0, session.nbPlaces);
        session.dateHeure = new Date(now - 1_000).toISOString();
        session.dateFin = new Date(now + 60 * 60 * 1000).toISOString();
        session.dureeMinutes = 60;
        session.statut = 'EN_COURS';
        return toStudySession(db, session, actor, now);
      });
    },

    async closeDemoElection(actorId: string, electionId: string): Promise<DemoElectionSummary> {
      if (!demoMode) throw new ForbiddenError('Les commandes de démonstration sont désactivées.');
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Les commandes de démonstration sont réservées au superadmin.');
        }
        const election = db.delegateElections.find((candidate) => candidate.id === electionId);
        const group = election && db.classGroups.find((candidate) => candidate.id === election.groupId);
        if (!election || !group) throw new NotFoundError('Élection introuvable.');
        if (election.status !== 'OUVERTE') {
          throw new ValidationError('Cette élection est déjà clôturée.');
        }
        const now = Date.now();
        election.closesAt = new Date(now).toISOString();
        settleElectionIfExpired(db, election, now);
        const winner = election.winnerId
          ? db.users.find((candidate) => candidate.id === election.winnerId)?.nomComplet ?? null
          : null;
        return {
          id: election.id,
          className: db.classes.find((candidate) => candidate.id === group.classeId)?.nom ?? 'Classe',
          groupOrdinal: group.ordinal,
          memberCount: group.memberIds.length,
          status: election.status,
          closesAt: election.closesAt,
          winnerName: winner,
        };
      });
    },

    async updateSessionStatus(
      actorId: string,
      sessionId: string,
      statut: 'ANNULEE',
    ): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul l’animateur peut changer le statut de cette session.');
        }
        advanceSessionSchedule(ses, Date.now(), rng);
        if (ses.statut === 'TERMINEE') {
          throw new ValidationError('Cette session est déjà terminée.');
        }
        ses.statut = statut;
        return toStudySession(db, ses, actor, Date.now());
      });
    },

    async listFeedbacksForSession(actorId: string, sessionId: string): Promise<SessionFeedback[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
      return db.feedbacks.filter((f) => f.sessionId === sessionId);
    },

    async submitFeedback(actorId: string, sessionId: string, input: CreateFeedbackInput): Promise<SessionFeedback> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.statut !== 'TERMINEE') {
          throw new ValidationError('Les avis ne peuvent être déposés qu’après la fin de la session.');
        }
        if (ses.animateurId === actor.id) {
          throw new ValidationError('L’animateur ne peut pas s’auto-évaluer.');
        }
        const already = db.feedbacks.some((f) => f.sessionId === sessionId && f.auteurId === actor.id);
        if (already) {
          throw new ConflictError('Vous avez déjà laissé un avis pour cette session.');
        }

        const fb: SessionFeedback = {
          id: `fb-${crypto.randomUUID().slice(0, 8)}`,
          sessionId,
          auteurId: actor.id,
          auteurNom: actor.nomComplet,
          animateurId: ses.animateurId,
          note: input.note,
          commentaire: input.commentaire,
          createdAt: new Date().toISOString(),
        };
        db.feedbacks.unshift(fb);
        return fb;
      });
    },

    async depositBulletin(
      actorId: string,
      input: DepositBulletinInput,
      attachment?: { originalName: string; buffer: Buffer },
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

export type TeachMeService = ReturnType<typeof createTeachMeService>;
