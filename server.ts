import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  currentSchoolYear,
  type AccountStatus,
  type AdminPublicationType,
  type BulletinAuditEntry,
  type BulletinSummary,
  type ClassCommunity,
  type CommunityPost,
  type Course,
  type DashboardInsights,
  type DecryptedBulletin,
  type EventFormat,
  type EventProposal,
  type GlobalPublication,
  type LeaderboardEntry,
  type LeaderboardLeague,
  type LearningProgress,
  type LibraryFolder,
  type LibraryResource,
  type OfficialProgram,
  type ProfileLearningData,
  type PublicUser,
  type SchoolClass,
  type SessionFeedback,
  type StudentAssessment,
  type StudySession,
} from './src/shared/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const SESSION_COOKIE = 'teachme_session';

const classesStore: SchoolClass[] = [
  { id: 'cls-cp', nom: 'CP', niveau: 'Primaire' },
  { id: 'cls-ce1', nom: 'CE1', niveau: 'Primaire' },
  { id: 'cls-ce2', nom: 'CE2', niveau: 'Primaire' },
  { id: 'cls-cm1', nom: 'CM1', niveau: 'Primaire' },
  { id: 'cls-cm2', nom: 'CM2', niveau: 'Primaire' },
  { id: 'cls-6e', nom: '6e', niveau: 'Collège' },
  { id: 'cls-5e', nom: '5e', niveau: 'Collège' },
  { id: 'cls-4e', nom: '4e', niveau: 'Collège' },
  { id: 'cls-3e', nom: '3e', niveau: 'Collège' },
  { id: 'cls-2nde', nom: 'Seconde', niveau: 'Lycée' },
  { id: 'cls-1re', nom: 'Première', niveau: 'Lycée' },
  { id: 'cls-tle', nom: 'Terminale', niveau: 'Lycée' },
];

type StoredUser = PublicUser & { passwordHash: string };

const usersStore: StoredUser[] = [
  {
    id: 'usr-admin',
    nomComplet: 'Coordination TeachMe',
    identifiant: 'admin',
    emailFoyer: 'coordination@teachme.mg',
    role: 'SUPERADMIN',
    statut: 'VALIDE',
    classeId: null,
    classeNom: null,
    bio: 'Coordination pédagogique et accompagnement des étudiants bénéficiaires.',
    avatarId: 2,
    hasGoogleLinked: false,
    hasPassword: true,
    mustChangePassword: false,
    passwordHash: 'TeachMeAdmin2026!',
  },
  {
    id: 'usr-koloina',
    nomComplet: 'Koloina Rakoto',
    identifiant: 'koloina',
    emailFoyer: 'famille.rakoto@teachme.mg',
    role: 'ETUDIANT_BENEFICIAIRE',
    statut: 'VALIDE',
    classeId: 'cls-3e',
    classeNom: '3e',
    bio: 'Passionnée de mathématiques et de physique, j’aide volontiers pour les révisions du BEPC.',
    avatarId: 5,
    hasGoogleLinked: false,
    hasPassword: true,
    mustChangePassword: false,
    passwordHash: 'TeachMe2026!',
  },
  {
    id: 'usr-tsiry',
    nomComplet: 'Tsiry Andriamamonjy',
    identifiant: 'tsiry',
    emailFoyer: 'tsiry@teachme.mg',
    role: 'ETUDIANT_EXTERNE',
    statut: 'VALIDE',
    classeId: 'cls-3e',
    classeNom: '3e',
    bio: 'Élève en 3e, binôme d’anglais et SVT.',
    avatarId: 11,
    hasGoogleLinked: true,
    hasPassword: true,
    mustChangePassword: false,
    passwordHash: 'TeachMe2026!',
  },
];

const coursesStore: Course[] = [
  {
    id: 'crs-fractions-cm2',
    titre: 'Fractions simples et décimales',
    matiere: 'Mathématiques',
    classeId: 'cls-cm2',
    classeNom: 'CM2',
    description:
      'Comprendre les fractions usuelles, les placer sur une droite graduée et passer de l’écriture fractionnaire au nombre décimal.',
    auteurNom: 'Équipe TeachMe',
    anneeScolaire: currentSchoolYear(),
    typeRessource: 'LECON',
    chapitre: 'Nombres et calculs',
    isPublic: true,
    videoId: '8a6c8e0f12a'.slice(0, 11),
    videoCredit: 'Khan Academy Francophone',
    videoDuration: '12 min',
    illustration: 'fractions',
    assets: [],
    quiz: [
      {
        question: 'Quelle fraction correspond à la moitié d’une unité ?',
        options: ['1/3', '1/2', '2/3', '1/4'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'crs-equations-3e',
    titre: 'Équations du premier degré et problèmes',
    matiere: 'Mathématiques',
    classeId: 'cls-3e',
    classeNom: '3e',
    description:
      'Mettre un problème en équation, résoudre ax + b = cx + d pas à pas et vérifier la cohérence de la solution.',
    auteurNom: 'Équipe TeachMe',
    anneeScolaire: currentSchoolYear(),
    typeRessource: 'LECON',
    chapitre: 'Calcul littéral et équations',
    isPublic: true,
    videoCredit: 'Yvan Monka',
    videoDuration: '15 min',
    youtubeSearchUrl: 'https://www.youtube.com/results?search_query=equations+premier+degre+3eme',
    illustration: 'equations',
    assets: [],
    quiz: [
      {
        question: 'Si 2x + 4 = 10, quelle est la valeur de x ?',
        options: ['2', '3', '4', '7'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'crs-mouvement-2nde',
    titre: 'Description du mouvement et vitesse',
    matiere: 'Physique-Chimie',
    classeId: 'cls-2nde',
    classeNom: 'Seconde',
    description:
      'Identifier un référentiel, tracer la trajectoire d’un point et calculer une vitesse moyenne ou instantanée.',
    auteurNom: 'Équipe TeachMe',
    anneeScolaire: currentSchoolYear(),
    typeRessource: 'LECON',
    chapitre: 'Mouvements et interactions',
    isPublic: true,
    videoCredit: 'Physique-Chimie Lycée',
    videoDuration: '11 min',
    youtubeSearchUrl: 'https://www.youtube.com/results?search_query=description+mouvement+seconde',
    illustration: 'mouvement',
    assets: [],
    quiz: [
      {
        question: 'Quelle est l’unité légale (SI) de la vitesse ?',
        options: ['km/h', 'm/s', 'm/min', 'cm/s'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'crs-svt-3e',
    titre: 'Génétique et transmission des caractères',
    matiere: 'SVT',
    classeId: 'cls-3e',
    classeNom: '3e',
    description:
      'Découvrir le rôle des chromosomes et de l’ADN dans la transmission des caractères héréditaires.',
    auteurNom: 'Équipe TeachMe',
    anneeScolaire: currentSchoolYear(),
    typeRessource: 'EXERCICE',
    chapitre: 'Diversité et unité des êtres humains',
    isPublic: true,
    videoCredit: 'SVT Madagascar',
    videoDuration: '14 min',
    youtubeSearchUrl: 'https://www.youtube.com/results?search_query=genetique+chromosomes+3eme',
    illustration: 'mouvement',
    assets: [],
  },
  {
    id: 'crs-francais-tle',
    titre: 'Méthodologie de la dissertation littéraire',
    matiere: 'Français',
    classeId: 'cls-tle',
    classeNom: 'Terminale',
    description:
      'Construire une problématique claire, bâtir un plan dialectique équilibré et rédiger une introduction efficace.',
    auteurNom: 'Équipe TeachMe',
    anneeScolaire: currentSchoolYear(),
    typeRessource: 'EXAMEN',
    chapitre: 'Épreuve écrite du Baccalauréat',
    isPublic: true,
    videoCredit: 'Bac Français',
    videoDuration: '18 min',
    youtubeSearchUrl: 'https://www.youtube.com/results?search_query=methodologie+dissertation+bac',
    illustration: 'default',
    assets: [],
  },
];

const eventProposalsStore: EventProposal[] = [];

const publicationsStore: GlobalPublication[] = [
  {
    id: 'pub-welcome',
    type: 'ANNONCE',
    titre: 'Bienvenue sur la nouvelle année scolaire TeachMe',
    contenu:
      'Retrouvez ici les actualités de votre classe, les sessions d’entraide et les quiz préparés par l’équipe pédagogique.',
    classeId: null,
    classeNom: null,
    imageKey: 'COLLABORATION',
    author: { id: 'usr-admin', nomComplet: 'Coordination TeachMe', avatarId: 2 },
    likeCount: 4,
    likedByMe: false,
    comments: [],
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
  },
];

const communityPostsStore: CommunityPost[] = [
  {
    id: 'post-1',
    groupId: 'grp-3e-1',
    groupOrdinal: 1,
    author: { id: 'usr-koloina', nomComplet: 'Koloina Rakoto', avatarId: 5 },
    content: 'Séance de révision sur les équations prévue jeudi après-midi pour le groupe 1.',
    likeCount: 3,
    likedByMe: false,
    comments: [],
    createdAt: new Date(Date.now() - 3_600_000).toISOString(),
  },
];

const assessmentsStore: StudentAssessment[] = [];

const sessionsStore: StudySession[] = [
  {
    id: 'ses-1',
    matiere: 'Mathématiques',
    theme: 'Préparation brevet : théorème de Thalès et réciproque',
    classeIds: ['cls-3e'],
    classeNom: '3e',
    animateurId: 'usr-koloina',
    animateurNom: 'Koloina Rakoto',
    dateHeure: new Date(Date.now() + 86_400_000).toISOString(),
    dateFin: new Date(Date.now() + 86_400_000 + 3_600_000).toISOString(),
    dureeMinutes: 60,
    nbPlaces: 8,
    inscritsCount: 2,
    isInscrit: false,
    invitedIds: [],
    statut: 'OUVERTE',
    meetUrl: 'https://meet.google.com',
    participantsVisible: true,
    inscritsDetails: [
      { id: 'usr-tsiry', nomComplet: 'Tsiry Andriamamonjy', identifiant: 'tsiry' },
    ],
  },
];

const sessionFeedbackStore = new Map<string, SessionFeedback[]>();
const sessionNotesStore = new Map<string, string>();

const foldersStore = new Map<string, LibraryFolder[]>();
const resourcesStore: LibraryResource[] = [];
const bulletinsStore: Array<{ summary: BulletinSummary; decrypted: DecryptedBulletin }> = [];
const bulletinAuditsStore: BulletinAuditEntry[] = [];
const officialProgramsStore: OfficialProgram[] = classesStore.map((c) => ({
  id: `prog-${c.id}`,
  classeId: c.id,
  classeNom: c.nom,
  niveau: c.niveau,
  status: 'INDEXE',
  publicationStatus: 'PUBLIEE',
  storagePath: `local:programmes/${c.id}.pdf`,
  updatedAt: new Date().toISOString(),
  plan: {
    title: `Programme officiel MEN · ${c.nom}`,
    sections: [
      {
        id: `sec-${c.id}-math`,
        matiere: 'Mathématiques',
        chapitre: 'Nombres, calculs et raisonnement',
        resume: `Socle fondamental de mathématiques pour la classe de ${c.nom}.`,
        objectifs: [
          'Maîtriser les calculs fondamentaux',
          'Résoudre des problèmes contextualisés',
          'Justifier une démarche mathématique',
        ],
        pretest: [
          {
            question: 'Quel est le résultat de 15 + 25 ?',
            options: ['35', '40', '45', '50'],
            correctIndex: 1,
          },
        ],
        quiz: [
          {
            question: 'Quelle méthode permet de vérifier une équation ?',
            options: [
              'Remplacer l’inconnue par la solution trouvée',
              'Changer le signe au hasard',
              'Ignorer le second membre',
              'Multiplier par zéro',
            ],
            correctIndex: 0,
          },
        ],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=mathematiques+${encodeURIComponent(c.nom)}`,
      },
    ],
  },
}));

const programProgressStore = new Map<string, LearningProgress>();
const completedCoursesByUser = new Map<string, Set<string>>();

function ensureUserFolders(userId: string): { rootId: string; folders: LibraryFolder[] } {
  let existing = foldersStore.get(userId);
  if (!existing) {
    const rootId = `fld-root-${userId}`;
    existing = [
      { id: rootId, nom: 'Mon Drive', parentId: null, isRoot: true, isDefault: true },
      { id: `fld-lessons-${userId}`, nom: 'Leçons', parentId: rootId, isRoot: false, isDefault: true, defaultKey: 'lessons' },
      { id: `fld-exercices-${userId}`, nom: 'Exercices', parentId: rootId, isRoot: false, isDefault: true, defaultKey: 'exercices' },
      { id: `fld-livres-${userId}`, nom: 'Livres', parentId: rootId, isRoot: false, isDefault: true, defaultKey: 'livres' },
      { id: `fld-audio-${userId}`, nom: 'Audios', parentId: rootId, isRoot: false, isDefault: true, defaultKey: 'audio' },
    ];
    foldersStore.set(userId, existing);
  }
  const root = existing.find((f) => f.isRoot) ?? existing[0];
  return { rootId: root.id, folders: existing };
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const result: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

function getSessionUser(req: Request): StoredUser | null {
  const cookies = parseCookies(req);
  const uid = cookies[SESSION_COOKIE];
  if (!uid) return null;
  return usersStore.find((u) => u.id === uid) ?? null;
}

function requireAuth(req: Request, res: Response): StoredUser | null {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ code: 'UNAUTHORIZED', message: 'Votre session a expiré. Reconnectez-vous.' });
    return null;
  }
  return user;
}

function paginate<T>(items: T[], cursor?: string, limit = 20) {
  const offset = cursor ? Math.max(0, Number(cursor) || 0) : 0;
  const slice = items.slice(offset, offset + limit);
  const nextOffset = offset + slice.length;
  return {
    items: slice,
    nextCursor: nextOffset < items.length ? String(nextOffset) : null,
    hasMore: nextOffset < items.length,
    totalCount: items.length,
  };
}

function buildInsights(user: StoredUser): DashboardInsights {
  const completedSet = completedCoursesByUser.get(user.id) ?? new Set<string>();
  const completedCount = completedSet.size;
  const totalXp = completedCount * 25 + 120;
  const weeklyXp = completedCount * 25 + 60;
  const league: LeaderboardLeague =
    totalXp >= 2500 ? 'DIAMANT' : totalXp >= 1200 ? 'PLATINE' : totalXp >= 600 ? 'OR' : totalXp >= 250 ? 'ARGENT' : 'BRONZE';

  const now = new Date();
  const weeklyStreak = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - idx));
    const dayShort = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    const isToday = idx === 6;
    return {
      isoDate: d.toISOString().slice(0, 10),
      dayShort,
      dayNumber: d.getDate(),
      minutes: isToday ? 25 : idx >= 4 ? 20 : 0,
      xpEarned: isToday ? 25 : idx >= 4 ? 20 : 0,
      active: idx >= 4,
      isToday,
    };
  });

  const relevantCourses = user.classeId
    ? coursesStore.filter((c) => c.classeId === user.classeId || c.isPublic)
    : coursesStore;

  return {
    stats: {
      totalXp,
      weeklyXp,
      league,
      rank: 1,
      totalPeers: Math.max(1, usersStore.filter((u) => u.role !== 'SUPERADMIN').length),
      streakDays: 3,
      goalsCompleted: completedCount,
      inProgressCourses: Math.max(0, relevantCourses.length - completedCount),
      completedCourses: completedCount,
    },
    weakSubjects: [],
    continueLearning: relevantCourses.slice(0, 2).map((c) => ({
      id: `prog-${c.id}`,
      courseId: c.id,
      title: c.titre,
      subject: c.matiere,
      classeNom: c.classeNom ?? 'Classe',
      completedLessons: completedSet.has(c.id) ? 1 : 0,
      totalLessons: 1,
      progressPercent: completedSet.has(c.id) ? 100 : 25,
      estimatedMinutesLeft: completedSet.has(c.id) ? 0 : 12,
    })),
    recommendedCourses: relevantCourses.slice(0, 4).map((c) => ({
      course: c,
      priority: 'RECOMMENDED',
      isCompleted: completedSet.has(c.id),
      reason: `Adapté à ${c.classeNom ?? 'votre parcours'}`,
    })),
    weeklyStreak,
    currentWeekLabel: 'Cette semaine',
    completedCourseIds: [...completedSet],
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Public endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/classes', (_req, res) => {
    res.json({ classes: classesStore });
  });

  app.get('/api/courses/public', (req, res) => {
    const classeId = typeof req.query.classeId === 'string' ? req.query.classeId : '';
    const matiere = typeof req.query.matiere === 'string' ? req.query.matiere : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLocaleLowerCase('fr') : '';
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : '';
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const limit = typeof req.query.limit === 'string' ? Math.min(100, Math.max(1, Number(req.query.limit) || 20)) : 20;

    let list = coursesStore.filter((c) => c.isPublic);
    if (courseId) list = list.filter((c) => c.id === courseId);
    if (classeId) list = list.filter((c) => c.classeId === classeId);
    if (matiere) list = list.filter((c) => c.matiere === matiere);
    if (search) {
      list = list.filter((c) =>
        [c.titre, c.matiere, c.description, c.classeNom ?? ''].some((f) => f.toLocaleLowerCase('fr').includes(search)),
      );
    }

    const subjects = Array.from(new Set(coursesStore.filter((c) => c.isPublic).map((c) => c.matiere))).sort((a, b) =>
      a.localeCompare(b, 'fr'),
    );
    const page = paginate(list, cursor, limit);
    res.json({
      courses: {
        ...page,
        schoolYears: [currentSchoolYear()],
        subjects,
      },
    });
  });

  app.post('/api/events/proposals', (req, res) => {
    const body = req.body as Partial<EventProposal>;
    const proposal: EventProposal = {
      id: `prop-${Date.now()}`,
      nomComplet: String(body.nomComplet ?? 'Partenaire'),
      email: String(body.email ?? ''),
      organisation: body.organisation ? String(body.organisation) : undefined,
      titre: String(body.titre ?? 'Proposition d’événement'),
      type: body.type ?? 'SALON_ETUDIANT',
      format: body.format ?? 'EN_LIGNE',
      lieu: body.lieu ? String(body.lieu) : undefined,
      periodeSouhaitee: body.periodeSouhaitee ? String(body.periodeSouhaitee) : undefined,
      description: String(body.description ?? ''),
      createdAt: new Date().toISOString(),
      publishedPublicationId: null,
    };
    eventProposalsStore.unshift(proposal);
    res.status(201).json({ proposal });
  });

  // Auth endpoints
  app.get('/api/auth/me', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Non authentifié.' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { identifiant, password } = req.body as { identifiant?: string; password?: string };
    const normalized = (identifiant ?? '').trim().toLocaleLowerCase('fr');
    const found = usersStore.find(
      (u) => u.identifiant.toLocaleLowerCase('fr') === normalized || u.emailFoyer.toLocaleLowerCase('fr') === normalized,
    );
    if (!found || found.passwordHash !== password) {
      res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Identifiant ou mot de passe incorrect.' });
      return;
    }
    if (found.statut === 'SUSPENDU') {
      res.status(403).json({ code: 'ACCOUNT_SUSPENDED', message: 'Ce compte est suspendu.' });
      return;
    }
    res.cookie(SESSION_COOKIE, found.id, { httpOnly: true, sameSite: 'lax', path: '/' });
    res.json({ user: toPublicUser(found) });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    res.json({ ok: true });
  });

  app.get('/api/auth/google/url', (req, res) => {
    const intent = req.query.intent === 'register' ? 'register' : 'login';
    res.json({ url: `/api/auth/google/popup?intent=${intent}`, configured: false });
  });

  app.get('/api/auth/google/popup', (_req, res) => {
    res.type('html').send(`<!doctype html><html><body><script>
      if (window.opener) {
        window.opener.postMessage({
          type: 'TEACHME_GOOGLE_AUTH',
          status: 'ERROR',
          message: 'La connexion Google OAuth nécessite une configuration Google Client ID dans cet environnement.'
        }, window.location.origin);
      }
      window.close();
    </script></body></html>`);
  });

  app.get('/api/auth/google/connect/url', (_req, res) => {
    res.json({ url: '/api/auth/google/popup', configured: false });
  });

  app.get('/api/auth/google/connect/status', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ connected: Boolean(user.hasGoogleLinked), email: user.hasGoogleLinked ? user.emailFoyer : null, storageMode: null });
  });

  app.post('/api/auth/google/setup-profile', (req, res) => {
    const { classeId, nomComplet } = req.body as { classeId?: string; nomComplet?: string };
    const cls = classesStore.find((c) => c.id === classeId) ?? classesStore[0];
    const newUser: StoredUser = {
      id: `usr-${Date.now()}`,
      nomComplet: (nomComplet ?? 'Étudiant').trim(),
      identifiant: `eleve_${Date.now().toString().slice(-4)}`,
      emailFoyer: `eleve.${Date.now().toString().slice(-4)}@teachme.mg`,
      role: 'ETUDIANT_EXTERNE',
      statut: 'VALIDE',
      classeId: cls.id,
      classeNom: cls.nom,
      avatarId: 0,
      hasGoogleLinked: true,
      hasPassword: false,
      mustChangePassword: false,
      passwordHash: '',
    };
    usersStore.push(newUser);
    res.cookie(SESSION_COOKIE, newUser.id, { httpOnly: true, sameSite: 'lax', path: '/' });
    res.json({ status: 'SIGNED_IN', user: toPublicUser(newUser), message: 'Compte activé.' });
  });

  app.post('/api/auth/change-password', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
    if (user.hasPassword && user.passwordHash !== currentPassword) {
      res.status(400).json({ code: 'INVALID_PASSWORD', message: 'Le mot de passe actuel est incorrect.' });
      return;
    }
    user.passwordHash = newPassword ?? user.passwordHash;
    user.hasPassword = true;
    user.mustChangePassword = false;
    res.json({ user: toPublicUser(user) });
  });

  // Profile & Learning
  app.put('/api/profile', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { nomComplet, classeId, bio, avatarId } = req.body as {
      nomComplet?: string;
      classeId?: string;
      bio?: string;
      avatarId?: number;
    };
    if (nomComplet) user.nomComplet = nomComplet.trim();
    if (classeId && user.role !== 'SUPERADMIN') {
      const cls = classesStore.find((c) => c.id === classeId);
      if (cls) {
        user.classeId = cls.id;
        user.classeNom = cls.nom;
      }
    }
    if (bio !== undefined) user.bio = bio;
    if (typeof avatarId === 'number') user.avatarId = avatarId;
    res.json({ user: toPublicUser(user) });
  });

  app.get('/api/profile/learning', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const learning: ProfileLearningData = {
      bulletins: [],
      badges: [],
    };
    res.json({ learning });
  });

  app.get('/api/profile/dashboard', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ insights: buildInsights(user) });
  });

  app.get('/api/profile/leaderboard', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const scope = req.query.scope === 'global' ? 'global' : 'classe';
    const classeId = typeof req.query.classeId === 'string' && req.query.classeId ? req.query.classeId : user.classeId;
    const peers = usersStore.filter(
      (u) => u.role !== 'SUPERADMIN' && (scope === 'global' || !classeId || u.classeId === classeId),
    );
    const entries: LeaderboardEntry[] = peers
      .map((peer) => {
        const count = (completedCoursesByUser.get(peer.id) ?? new Set()).size;
        const xp = count * 25 + 120;
        return {
          userId: peer.id,
          nomComplet: peer.nomComplet,
          identifiant: peer.identifiant,
          classeNom: peer.classeNom ?? 'Classe',
          avatarId: peer.avatarId ?? 0,
          rank: 1,
          xp,
          weeklyXp: count * 25 + 60,
          streakDays: 3,
          completedLessons: count,
          league: (xp >= 250 ? 'ARGENT' : 'BRONZE') as LeaderboardLeague,
          isCurrentUser: peer.id === user.id,
        };
      })
      .sort((a, b) => b.weeklyXp - a.weeklyXp)
      .map((entry, index) => ({ ...entry, rank: index + 1 }));

    const currentUser = entries.find((e) => e.userId === user.id) ?? null;
    res.json({
      leaderboard: {
        classeNom: scope === 'classe' ? (classesStore.find((c) => c.id === classeId)?.nom ?? user.classeNom) : null,
        entries,
        currentUser,
        nextLeague: { name: 'ARGENT', xpRemaining: Math.max(0, 250 - (currentUser?.xp ?? 0)) },
        promotionCutoffRank: 3,
      },
    });
  });

  // Courses (authenticated)
  app.get('/api/courses', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const classeId = typeof req.query.classeId === 'string' ? req.query.classeId : '';
    const visibility = typeof req.query.visibility === 'string' ? req.query.visibility : 'ALL';
    const typeRessource = typeof req.query.typeRessource === 'string' ? req.query.typeRessource : '';
    const matiere = typeof req.query.matiere === 'string' ? req.query.matiere : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLocaleLowerCase('fr') : '';
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : '';
    const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
    const limit = typeof req.query.limit === 'string' ? Math.min(100, Math.max(1, Number(req.query.limit) || 40)) : 40;

    let list = [...coursesStore];
    if (courseId) list = list.filter((c) => c.id === courseId);
    if (classeId) list = list.filter((c) => c.classeId === classeId);
    else if (user.role !== 'SUPERADMIN' && user.classeId && !courseId) {
      list = list.filter((c) => c.classeId === user.classeId || c.isPublic);
    }
    if (visibility === 'PUBLIC') list = list.filter((c) => Boolean(c.isPublic));
    if (visibility === 'PRIVATE') list = list.filter((c) => !c.isPublic);
    if (typeRessource) list = list.filter((c) => (c.typeRessource ?? 'LECON') === typeRessource);
    if (matiere) list = list.filter((c) => c.matiere === matiere);
    if (search) {
      list = list.filter((c) =>
        [c.titre, c.matiere, c.description, c.classeNom ?? ''].some((f) => f.toLocaleLowerCase('fr').includes(search)),
      );
    }

    const subjects = Array.from(new Set(coursesStore.map((c) => c.matiere))).sort((a, b) => a.localeCompare(b, 'fr'));
    const page = paginate(list, cursor, limit);
    res.json({
      courses: {
        ...page,
        schoolYears: [currentSchoolYear()],
        subjects,
      },
    });
  });

  app.post('/api/courses', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as Partial<Course>;
    const cls = classesStore.find((c) => c.id === body.classeId) ?? classesStore[0];
    const course: Course = {
      id: `crs-${Date.now()}`,
      titre: String(body.titre ?? 'Nouveau cours'),
      matiere: String(body.matiere ?? 'Général'),
      classeId: cls.id,
      classeNom: cls.nom,
      description: String(body.description ?? ''),
      auteurNom: user.nomComplet,
      anneeScolaire: body.anneeScolaire ?? currentSchoolYear(),
      typeRessource: body.typeRessource ?? 'LECON',
      chapitre: body.chapitre,
      isPublic: Boolean(body.isPublic),
      videoId: body.videoId,
      videoCredit: body.videoCredit,
      illustration: body.illustration ?? 'default',
      assets: [],
      createdAt: new Date().toISOString(),
    };
    coursesStore.unshift(course);
    res.status(201).json({ course });
  });

  app.patch('/api/courses/:id/visibility', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const course = coursesStore.find((c) => c.id === req.params.id);
    if (!course) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Cours introuvable.' });
      return;
    }
    course.isPublic = Boolean((req.body as { isPublic?: boolean }).isPublic);
    res.json({ course });
  });

  app.post('/api/courses/:id/complete', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    let set = completedCoursesByUser.get(user.id);
    if (!set) {
      set = new Set();
      completedCoursesByUser.set(user.id, set);
    }
    const alreadyCompleted = set.has(req.params.id);
    set.add(req.params.id);
    res.json({
      completion: {
        alreadyCompleted,
        xpEarned: alreadyCompleted ? 0 : 25,
        totalXp: set.size * 25 + 120,
      },
    });
  });

  app.post('/api/courses/:id/assets', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const course = coursesStore.find((c) => c.id === req.params.id);
    if (!course) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Cours introuvable.' });
      return;
    }
    res.json({ course });
  });

  // Community & Assessments
  app.get('/api/community', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const classeId = user.classeId ?? 'cls-3e';
    const classeNom = user.classeNom ?? '3e';
    const groupId = `grp-${classeId}-1`;
    const feedItems = [
      ...publicationsStore
        .filter((p) => !p.classeId || p.classeId === classeId)
        .map((item) => ({ kind: 'publication' as const, item })),
      ...communityPostsStore.map((item) => ({ kind: 'post' as const, item })),
    ];
    const community: ClassCommunity = {
      classeId,
      classeNom,
      currentGroupId: groupId,
      groups: [
        {
          id: groupId,
          ordinal: 1,
          memberCount: usersStore.filter((u) => u.classeId === classeId).length,
          isMyGroup: true,
          delegate: { id: 'usr-koloina', nomComplet: 'Koloina Rakoto' },
        },
      ],
      currentElection: null,
      feed: paginate(feedItems, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, 20),
    };
    res.json({ community });
  });

  app.post('/api/community/groups/:groupId/posts', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const content = String((req.body as { content?: string }).content ?? '').trim();
    communityPostsStore.unshift({
      id: `post-${Date.now()}`,
      groupId: req.params.groupId,
      groupOrdinal: 1,
      author: { id: user.id, nomComplet: user.nomComplet, avatarId: user.avatarId ?? 0 },
      content,
      likeCount: 0,
      likedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true });
  });

  app.post('/api/community/posts/:postId/comments', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const content = String((req.body as { content?: string }).content ?? '').trim();
    const comment = {
      id: `cmt-${Date.now()}`,
      author: { id: user.id, nomComplet: user.nomComplet, avatarId: user.avatarId ?? 0 },
      content,
      createdAt: new Date().toISOString(),
    };
    const post = communityPostsStore.find((p) => p.id === req.params.postId);
    if (post) post.comments.push(comment);
    const pub = publicationsStore.find((p) => p.id === req.params.postId);
    if (pub) pub.comments.push(comment);
    res.status(201).json({ ok: true });
  });

  app.post('/api/community/posts/:postId/like', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const post = communityPostsStore.find((p) => p.id === req.params.postId);
    if (post) {
      post.likedByMe = !post.likedByMe;
      post.likeCount += post.likedByMe ? 1 : -1;
      res.json({ liked: post.likedByMe });
      return;
    }
    const pub = publicationsStore.find((p) => p.id === req.params.postId);
    if (pub) {
      pub.likedByMe = !pub.likedByMe;
      pub.likeCount += pub.likedByMe ? 1 : -1;
      res.json({ liked: pub.likedByMe });
      return;
    }
    res.json({ liked: false });
  });

  app.post('/api/community/publications/:id/answer', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const pub = publicationsStore.find((p) => p.id === req.params.id);
    if (!pub || !pub.quiz) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Quiz introuvable.' });
      return;
    }
    const optionIndex = Number((req.body as { optionIndex?: number }).optionIndex ?? 0);
    pub.quiz.myAnswerIndex = optionIndex;
    pub.quiz.responseCount += 1;
    res.json({ publication: pub });
  });

  app.post('/api/community/publications/:id/participate', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const pub = publicationsStore.find((p) => p.id === req.params.id);
    if (!pub) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Événement introuvable.' });
      return;
    }
    if (!pub.isRegisteredForEvent) {
      pub.isRegisteredForEvent = true;
      pub.eventParticipantCount = (pub.eventParticipantCount ?? 0) + 1;
    }
    res.json({ publication: pub });
  });

  app.post('/api/community/elections/:id/votes', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ accepted: true, status: 'OUVERTE' });
  });

  app.get('/api/assessments', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const list = user.classeId ? assessmentsStore.filter((a) => a.classeId === user.classeId) : assessmentsStore;
    res.json({ assessments: list });
  });

  app.post('/api/assessments/:id/submit', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const assessment = assessmentsStore.find((a) => a.id === req.params.id);
    if (!assessment) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Examen introuvable.' });
      return;
    }
    const answers = (req.body as { answers?: number[] }).answers ?? [];
    assessment.myAttempt = {
      score: answers.length,
      total: assessment.questions.length,
      submittedAt: new Date().toISOString(),
    };
    res.json({ assessment });
  });

  // Official Programs
  app.get('/api/official-programs/classes/:classeId/published', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const program = officialProgramsStore.find((p) => p.classeId === req.params.classeId && p.publicationStatus === 'PUBLIEE') ?? null;
    res.json({ program });
  });

  app.get('/api/official-programs/:id/progress', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const key = `${user.id}:${req.params.id}`;
    let progress = programProgressStore.get(key);
    if (!progress) {
      const program = officialProgramsStore.find((p) => p.id === req.params.id);
      progress = {
        xp: 0,
        league: 'BRONZE',
        chapters: (program?.plan?.sections ?? []).map((s, idx) => ({
          chapterId: s.id,
          status: idx === 0 ? 'OUVERT' : 'VERROUILLE',
          xpEarned: 0,
          pretestPassed: false,
          notes: '',
        })),
      };
      programProgressStore.set(key, progress);
    }
    res.json({
      progress,
      leaderboard: [
        { userId: user.id, nomComplet: user.nomComplet, identifiant: user.identifiant, weeklyXp: progress.xp },
      ],
    });
  });

  app.post('/api/official-programs/:id/chapters/:chapterId/pretest', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const key = `${user.id}:${req.params.id}`;
    const progress = programProgressStore.get(key);
    const chapter = progress?.chapters.find((c) => c.chapterId === req.params.chapterId);
    if (chapter) chapter.pretestPassed = true;
    res.json({ progress, score: 100, passed: true });
  });

  app.post('/api/official-programs/:id/chapters/:chapterId/quiz', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const key = `${user.id}:${req.params.id}`;
    const progress = programProgressStore.get(key);
    if (progress) {
      const idx = progress.chapters.findIndex((c) => c.chapterId === req.params.chapterId);
      if (idx >= 0) {
        progress.chapters[idx].status = 'TERMINE';
        progress.chapters[idx].xpEarned = 50;
        progress.xp += 50;
        if (progress.chapters[idx + 1]) progress.chapters[idx + 1].status = 'OUVERT';
      }
    }
    res.json({ progress, score: 100 });
  });

  app.patch('/api/official-programs/:id/chapters/:chapterId/notes', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const key = `${user.id}:${req.params.id}`;
    const progress = programProgressStore.get(key);
    const chapter = progress?.chapters.find((c) => c.chapterId === req.params.chapterId);
    if (chapter) chapter.notes = String((req.body as { notes?: string }).notes ?? '');
    res.json({ progress });
  });

  app.get('/api/official-programs/context', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ chunks: [] });
  });

  // Library
  app.get('/api/library', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const scope = (req.query.scope as 'owned' | 'shared' | 'public') ?? 'owned';
    const folderId = typeof req.query.folderId === 'string' ? req.query.folderId : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLocaleLowerCase('fr') : '';
    const { rootId, folders } = ensureUserFolders(user.id);

    const ownedAll = resourcesStore.filter((r) => r.ownerId === user.id);
    const sharedAll = resourcesStore.filter(
      (r) => r.ownerId !== user.id && (r.sharedWithIds.includes(user.id) || r.sharedWithIdentifiants.includes(user.identifiant)),
    );
    const publicAll = resourcesStore.filter((r) => r.visibility === 'PUBLIC_PLATFORM');

    let list = scope === 'shared' ? sharedAll : scope === 'public' ? publicAll : ownedAll;
    if (scope === 'owned' && folderId && !search) {
      list = list.filter((r) => r.folderId === folderId);
    }
    if (search) {
      list = list.filter((r) =>
        [r.titre, r.fileName, r.matiere].some((f) => f.toLocaleLowerCase('fr').includes(search)),
      );
    }

    const folderCounts: Record<string, number> = {};
    for (const f of folders) {
      folderCounts[f.id] = ownedAll.filter((r) => r.folderId === f.id).length;
    }

    res.json({
      rootFolderId: rootId,
      folders,
      folderCounts,
      counts: {
        owned: ownedAll.length,
        sharedWithMe: sharedAll.length,
        publicPlatform: publicAll.length,
      },
      resources: paginate(list, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, 30),
    });
  });

  app.get('/api/library/recipients', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLocaleLowerCase('fr') : '';
    const recipients = usersStore
      .filter((u) => u.id !== user.id && u.role !== 'SUPERADMIN')
      .filter((u) => !search || u.nomComplet.toLocaleLowerCase('fr').includes(search) || u.identifiant.toLocaleLowerCase('fr').includes(search))
      .map((u) => ({
        id: u.id,
        nomComplet: u.nomComplet,
        identifiant: u.identifiant,
        classeNom: u.classeNom,
        avatarId: u.avatarId ?? 0,
      }));
    res.json({ recipients });
  });

  app.post('/api/library/folders', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { folders, rootId } = ensureUserFolders(user.id);
    const body = req.body as { nom?: string; parentId?: string };
    const folder: LibraryFolder = {
      id: `fld-${Date.now()}`,
      nom: String(body.nom ?? 'Nouveau dossier').trim(),
      parentId: body.parentId ?? rootId,
      isRoot: false,
      isDefault: false,
    };
    folders.push(folder);
    res.status(201).json({ folder });
  });

  app.patch('/api/library/folders/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { folders } = ensureUserFolders(user.id);
    const folder = folders.find((f) => f.id === req.params.id);
    if (!folder) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Dossier introuvable.' });
      return;
    }
    const body = req.body as { nom?: string; parentId?: string };
    if (body.nom !== undefined) folder.nom = body.nom.trim();
    if (body.parentId !== undefined) folder.parentId = body.parentId;
    res.json({ folder });
  });

  app.delete('/api/library/folders/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { folders } = ensureUserFolders(user.id);
    const idx = folders.findIndex((f) => f.id === req.params.id && !f.isRoot);
    if (idx >= 0) folders.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/library', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { rootId } = ensureUserFolders(user.id);
    const resource: LibraryResource = {
      id: `res-${Date.now()}`,
      titre: 'Document importé',
      fileName: 'document.txt',
      matiere: 'Général',
      type: 'NOTE',
      sizeBytes: 256,
      folderId: rootId,
      ownerId: user.id,
      ownerNom: user.nomComplet,
      visibility: 'PRIVATE',
      sharedWithIds: [],
      sharedWithIdentifiants: [],
      createdAt: new Date().toISOString(),
    };
    resourcesStore.unshift(resource);
    res.status(201).json({ resource });
  });

  app.patch('/api/library/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const resource = resourcesStore.find((r) => r.id === req.params.id);
    if (!resource) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Ressource introuvable.' });
      return;
    }
    const body = req.body as { titre?: string; fileName?: string; folderId?: string | null };
    if (body.titre !== undefined) resource.titre = body.titre;
    if (body.fileName !== undefined) resource.fileName = body.fileName;
    if (body.folderId !== undefined) resource.folderId = body.folderId;
    res.json({ resource });
  });

  app.patch('/api/library/:id/folder', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const resource = resourcesStore.find((r) => r.id === req.params.id);
    if (resource) resource.folderId = (req.body as { folderId?: string | null }).folderId ?? null;
    res.json({ ok: true });
  });

  app.patch('/api/library/:id/visibility', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const resource = resourcesStore.find((r) => r.id === req.params.id);
    if (!resource) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Ressource introuvable.' });
      return;
    }
    const body = req.body as { visibility: LibraryResource['visibility']; sharedWithIdentifiants: string[] };
    resource.visibility = body.visibility;
    resource.sharedWithIdentifiants = body.sharedWithIdentifiants ?? [];
    res.json({ resource });
  });

  app.delete('/api/library/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const idx = resourcesStore.findIndex((r) => r.id === req.params.id);
    if (idx >= 0) resourcesStore.splice(idx, 1);
    res.json({ ok: true });
  });

  app.get('/api/library/:id/download', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const resource = resourcesStore.find((r) => r.id === req.params.id);
    res.type('text/plain').send(resource ? `${resource.titre}\n\nFichier de démonstration TeachMe.` : 'Contenu indisponible');
  });

  // Sessions
  app.get('/api/sessions', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const statut = typeof req.query.statut === 'string' ? req.query.statut : '';
    let list = [...sessionsStore];
    if (statut === 'LIVE') list = list.filter((s) => s.statut === 'EN_COURS');
    else if (statut) list = list.filter((s) => s.statut === statut);
    res.json({ sessions: paginate(list, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, 20) });
  });

  app.post('/api/sessions', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as {
      matiere: string;
      theme: string;
      classeIds: string[];
      dateHeure: string;
      dateFin: string;
      nbPlaces: number;
    };
    const clsNames = body.classeIds
      .map((id) => classesStore.find((c) => c.id === id)?.nom)
      .filter(Boolean)
      .join(', ');
    const dureeMinutes = Math.max(30, Math.round((Date.parse(body.dateFin) - Date.parse(body.dateHeure)) / 60_000));
    const session: StudySession = {
      id: `ses-${Date.now()}`,
      matiere: body.matiere,
      theme: body.theme,
      classeIds: body.classeIds,
      classeNom: clsNames || user.classeNom || 'Classe',
      animateurId: user.id,
      animateurNom: user.nomComplet,
      dateHeure: body.dateHeure,
      dateFin: body.dateFin,
      dureeMinutes,
      nbPlaces: body.nbPlaces,
      inscritsCount: 0,
      isInscrit: false,
      invitedIds: [],
      statut: 'OUVERTE',
      meetUrl: 'https://meet.google.com',
      participantsVisible: true,
      inscritsDetails: [],
    };
    sessionsStore.unshift(session);
    res.status(201).json({ session });
  });

  app.patch('/api/sessions/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const session = sessionsStore.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Session introuvable.' });
      return;
    }
    Object.assign(session, req.body);
    res.json({ session });
  });

  app.delete('/api/sessions/:id', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const idx = sessionsStore.findIndex((s) => s.id === req.params.id);
    if (idx >= 0) sessionsStore.splice(idx, 1);
    res.json({ ok: true });
  });

  app.post('/api/sessions/:id/register', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const session = sessionsStore.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Session introuvable.' });
      return;
    }
    if (!session.isInscrit) {
      session.isInscrit = true;
      session.inscritsCount += 1;
      session.inscritsDetails = [
        ...(session.inscritsDetails ?? []),
        { id: user.id, nomComplet: user.nomComplet, identifiant: user.identifiant },
      ];
    }
    res.json({ session });
  });

  app.post('/api/sessions/:id/invite', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const session = sessionsStore.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Session introuvable.' });
      return;
    }
    res.json({ session });
  });

  app.post('/api/sessions/:id/invitation-response', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const session = sessionsStore.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Session introuvable.' });
      return;
    }
    session.invitationStatus = (req.body as { response: 'ACCEPTEE' | 'REFUSEE' }).response;
    res.json({ session });
  });

  app.patch('/api/sessions/:id/status', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const session = sessionsStore.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Session introuvable.' });
      return;
    }
    session.statut = (req.body as { statut: StudySession['statut'] }).statut;
    res.json({ session });
  });

  app.get('/api/sessions/:id/feedback', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ feedbacks: sessionFeedbackStore.get(req.params.id) ?? [] });
  });

  app.post('/api/sessions/:id/feedback', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as { note: number; commentaire: string };
    const feedback: SessionFeedback = {
      id: `fb-${Date.now()}`,
      auteurNom: user.nomComplet,
      note: body.note,
      commentaire: body.commentaire,
      createdAt: new Date().toISOString(),
    };
    const list = sessionFeedbackStore.get(req.params.id) ?? [];
    list.unshift(feedback);
    sessionFeedbackStore.set(req.params.id, list);
    res.status(201).json({ feedback });
  });

  app.get('/api/sessions/:id/notes', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ notes: sessionNotesStore.get(`${user.id}:${req.params.id}`) ?? '', googleDocUrl: null, docsError: null });
  });

  app.put('/api/sessions/:id/notes', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const notes = String((req.body as { notes?: string }).notes ?? '');
    sessionNotesStore.set(`${user.id}:${req.params.id}`, notes);
    res.json({ notes, googleDocUrl: null, docsError: null });
  });

  // Bulletins
  app.get('/api/bulletins', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const list =
      user.role === 'SUPERADMIN'
        ? bulletinsStore.map((b) => b.summary)
        : bulletinsStore.filter((b) => b.summary.etudiantIdentifiant === user.identifiant).map((b) => b.summary);
    res.json({ bulletins: list });
  });

  app.post('/api/bulletins', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const id = `bul-${Date.now()}`;
    const summary: BulletinSummary = {
      id,
      etudiantNom: user.nomComplet,
      etudiantIdentifiant: user.identifiant,
      classeNom: user.classeNom ?? 'Classe',
      periode: 'Trimestre en cours',
      fingerprint: `aes256-${Date.now().toString(16)}`,
      createdAt: new Date().toISOString(),
    };
    const decrypted: DecryptedBulletin = {
      id,
      etudiantNom: user.nomComplet,
      etablissement: 'Établissement partenaire',
      classeNom: user.classeNom ?? 'Classe',
      periode: summary.periode,
      moyenneGenerale: 14.0,
      redoublement: false,
      matieresNotes: 'Mathématiques: 15/20\nFrançais: 13/20',
      fingerprint: summary.fingerprint,
    };
    bulletinsStore.unshift({ summary, decrypted });
    res.status(201).json({ bulletin: summary });
  });

  app.post('/api/bulletins/:id/decrypt', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const found = bulletinsStore.find((b) => b.summary.id === req.params.id);
    if (!found) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Bulletin introuvable.' });
      return;
    }
    bulletinAuditsStore.unshift({
      id: `aud-${Date.now()}`,
      superadminIdentifiant: user.identifiant,
      etudiantNom: found.summary.etudiantNom,
      periode: found.summary.periode,
      accessedAt: new Date().toISOString(),
    });
    res.json({ bulletin: found.decrypted });
  });

  app.get('/api/bulletins/audits', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ audits: bulletinAuditsStore });
  });

  // Admin
  app.get('/api/admin/users', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLocaleLowerCase('fr') : '';
    const statut = typeof req.query.statut === 'string' ? (req.query.statut as AccountStatus) : undefined;
    let list = usersStore.map(toPublicUser);
    if (statut) list = list.filter((u) => u.statut === statut);
    if (search) {
      list = list.filter((u) =>
        [u.nomComplet, u.identifiant, u.emailFoyer].some((f) => f.toLocaleLowerCase('fr').includes(search)),
      );
    }
    res.json({ users: paginate(list, typeof req.query.cursor === 'string' ? req.query.cursor : undefined, 50) });
  });

  app.post('/api/admin/beneficiaries', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as {
      nomComplet: string;
      identifiant: string;
      emailFoyer: string;
      password: string;
      classeId: string;
    };
    const cls = classesStore.find((c) => c.id === body.classeId) ?? classesStore[0];
    const created: StoredUser = {
      id: `usr-${Date.now()}`,
      nomComplet: body.nomComplet,
      identifiant: body.identifiant,
      emailFoyer: body.emailFoyer,
      role: 'ETUDIANT_BENEFICIAIRE',
      statut: 'VALIDE',
      classeId: cls.id,
      classeNom: cls.nom,
      avatarId: 0,
      hasGoogleLinked: false,
      hasPassword: true,
      mustChangePassword: true,
      passwordHash: body.password,
    };
    usersStore.push(created);
    res.status(201).json({ user: toPublicUser(created), message: 'Compte bénéficiaire créé et activé.' });
  });

  app.patch('/api/admin/users/:id/status', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const target = usersStore.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Utilisateur introuvable.' });
      return;
    }
    target.statut = (req.body as { statut: AccountStatus }).statut;
    res.json({ user: toPublicUser(target) });
  });

  app.post('/api/admin/classes', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const { nom, niveau } = req.body as { nom: string; niveau: string };
    const classe: SchoolClass = { id: `cls-${Date.now()}`, nom, niveau };
    classesStore.push(classe);
    res.status(201).json({ classe });
  });

  app.get('/api/admin/event-proposals', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ proposals: eventProposalsStore });
  });

  app.post('/api/admin/event-proposals/:id/publish', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const proposal = eventProposalsStore.find((p) => p.id === req.params.id);
    if (!proposal) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Proposition introuvable.' });
      return;
    }
    const pub: GlobalPublication = {
      id: `pub-${Date.now()}`,
      type: 'EVENEMENT',
      titre: proposal.titre,
      contenu: proposal.description,
      eventFormat: proposal.format,
      eventLieu: proposal.lieu,
      eventPeriod: proposal.periodeSouhaitee,
      author: { id: user.id, nomComplet: user.nomComplet, avatarId: user.avatarId ?? 0 },
      likeCount: 0,
      likedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    publicationsStore.unshift(pub);
    proposal.publishedPublicationId = pub.id;
    res.json({ publication: pub });
  });

  app.get('/api/admin/publications', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ publications: publicationsStore });
  });

  app.post('/api/admin/publications', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as {
      type: AdminPublicationType;
      titre: string;
      contenu: string;
      classeId?: string;
      imageKey?: GlobalPublication['imageKey'];
      videoId?: string;
      quizOptions?: string[];
      quizCorrectIndex?: number;
      eventStartsAt?: string;
      eventFormat?: EventFormat;
      eventLieu?: string;
    };
    const cls = body.classeId ? classesStore.find((c) => c.id === body.classeId) : undefined;
    const publication: GlobalPublication = {
      id: `pub-${Date.now()}`,
      type: body.type,
      titre: body.titre,
      contenu: body.contenu,
      classeId: cls?.id ?? null,
      classeNom: cls?.nom ?? null,
      imageKey: body.imageKey,
      videoId: body.videoId,
      author: { id: user.id, nomComplet: user.nomComplet, avatarId: user.avatarId ?? 0 },
      likeCount: 0,
      likedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
      eventStartsAt: body.eventStartsAt,
      eventFormat: body.eventFormat,
      eventLieu: body.eventLieu,
      quiz: body.quizOptions?.length
        ? {
            options: body.quizOptions,
            responseCount: 0,
            correctAnswerIndex: body.quizCorrectIndex ?? 0,
          }
        : undefined,
    };
    publicationsStore.unshift(publication);
    res.status(201).json({ publication });
  });

  app.post('/api/admin/assessments', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const body = req.body as {
      classeId: string;
      titre: string;
      matiere: string;
      consigne: string;
      startsAt: string;
      endsAt: string;
      questions: Array<{ enonce: string; options: string[] }>;
    };
    const cls = classesStore.find((c) => c.id === body.classeId) ?? classesStore[0];
    const created: StudentAssessment = {
      id: `asm-${Date.now()}`,
      titre: body.titre,
      matiere: body.matiere,
      classeId: cls.id,
      classeNom: cls.nom,
      consigne: body.consigne,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      questions: body.questions.map((q) => ({ enonce: q.enonce, options: q.options })),
      myAttempt: null,
    };
    assessmentsStore.unshift(created);
    res.status(201).json({ assessment: { id: created.id } });
  });

  app.get('/api/admin/official-programs', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ programs: officialProgramsStore });
  });

  app.post('/api/admin/official-programs/synchronize', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ programs: officialProgramsStore });
  });

  app.post('/api/admin/official-programs/synchronize-and-publish', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    res.json({ programs: officialProgramsStore, publishedCount: officialProgramsStore.length, coursesCreated: 0 });
  });

  app.post('/api/admin/official-programs/:id/analyze', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const program = officialProgramsStore.find((p) => p.id === req.params.id);
    if (program) program.publicationStatus = 'BROUILLON';
    res.json({ program });
  });

  app.post('/api/admin/official-programs/:id/validate', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const program = officialProgramsStore.find((p) => p.id === req.params.id);
    if (program) program.publicationStatus = 'VALIDEE';
    res.json({ program });
  });

  app.post('/api/admin/official-programs/:id/publish', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const program = officialProgramsStore.find((p) => p.id === req.params.id);
    if (program) program.publicationStatus = 'PUBLIEE';
    res.json({ program });
  });

  app.post('/api/admin/official-programs/classes/:classeId/upload', (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return;
    const program = officialProgramsStore.find((p) => p.classeId === req.params.classeId) ?? officialProgramsStore[0];
    res.json({ program });
  });

  app.get('/api/admin/official-programs/:id/download', (_req, res) => {
    res.type('text/plain').send('Programme officiel MEN (aperçu local).');
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Route API introuvable.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Erreur interne du serveur.';
    res.status(500).json({ code: 'INTERNAL_ERROR', message });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`TeachMe server running on http://${HOST}:${PORT}`);
  });
}

void startServer();
