import { currentSchoolYear, type Course } from '@teachme/shared';
import { assignStudentToClassGroup, ensureDefaultLibraryFolders } from '@/models/jsonStore.js';
import type { DataStore, StoredAssessment, StoredUser, TeachMeDatabase } from '@/types/database.js';
import type { EncryptionService, PasswordHasher } from '@/types/security.js';
import type { FileStorage } from '@/types/storage.js';
import { seedDemoContent } from './seedDemoContent.js';
import { seedDemoCurriculum } from './seedDemoCurriculum.js';
import { seedDemoElections } from './seedDemoElections.js';
import { seedDemoLearningData } from './seedDemoLearningData.js';
import { seedDemoLiveSession } from './seedDemoLiveSession.js';
import { seedDemoUsers } from './seedDemoUsers.js';

export const DEFAULT_LOCAL_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? 'TeachMe_Admin!2026';
export const DEFAULT_LOCAL_STUDENT_PASSWORD = process.env.DEMO_STUDENT_PASSWORD ?? 'TeachMe_Eleve!2026';
export const DEFAULT_MAHERY_PASSWORD = process.env.DEMO_MAHERY_PASSWORD ?? 'Mahery123456789';

export type LocalDemoSeedSummary = {
  createdStudents: number;
  totalDemoStudents: number;
  totalCourses: number;
  totalResources: number;
  totalSessions: number;
  totalPublications: number;
  curriculumResources: number;
  liveTestParticipants: string[];
};

function addCourseIfMissing(db: TeachMeDatabase, course: Course): void {
  if (!db.courses.some((candidate) => candidate.id === course.id)) {
    db.courses.push(course);
  }
}

function seedAdditionalMockAccounts(
  db: TeachMeDatabase,
  now: Date,
  nowIso: string,
  studentPasswordHash: string,
  maheryPasswordHash: string,
  encryption: EncryptionService,
): { mahery: StoredUser; terminaleDemo: StoredUser | undefined } {
  const terminaleClass = db.classes.find((candidate) => candidate.nom === 'Terminale') ?? db.classes[db.classes.length - 1];
  const troisiemeClass = db.classes.find((candidate) => candidate.nom === '3e') ?? db.classes[0];
  if (!terminaleClass || !troisiemeClass) {
    throw new Error('Classes par défaut introuvables pour les comptes mock.');
  }

  let mahery = db.users.find((user) => user.identifiant.toLocaleLowerCase('fr') === 'mahery.raza');
  if (!mahery) {
    mahery = {
      id: 'demo-student-mahery-raza',
      identifiant: 'mahery.raza',
      emailFoyer: 'mahery.raza@example.test',
      nomComplet: 'Mahery Razafindrakoto',
      passwordHash: maheryPasswordHash,
      role: 'ETUDIANT_BENEFICIAIRE',
      statut: 'VALIDE',
      classeId: terminaleClass.id,
      bio: 'Élève en Terminale Scientifique — préparation au Baccalauréat.',
      avatarId: 2,
      createdAt: nowIso,
      emailVerifiedAt: nowIso,
      requiresPasswordSetup: false,
      requiresEmailVerification: false,
    };
    db.users.push(mahery);
    assignStudentToClassGroup(db, mahery, now);
  }

  let pending = db.users.find((user) => user.identifiant.toLocaleLowerCase('fr') === 'aina.pending');
  if (!pending) {
    pending = {
      id: 'demo-student-aina-pending',
      identifiant: 'aina.pending',
      emailFoyer: 'aina.pending@example.test',
      nomComplet: 'Aina Rakoto (En attente)',
      passwordHash: studentPasswordHash,
      role: 'ETUDIANT_EXTERNE',
      statut: 'EN_ATTENTE',
      classeId: troisiemeClass.id,
      bio: 'Compte en attente de validation pour tester la file administrateur.',
      avatarId: 5,
      createdAt: nowIso,
      emailVerifiedAt: nowIso,
      requiresPasswordSetup: false,
      requiresEmailVerification: false,
    };
    db.users.push(pending);
  }

  const periods = ['Trimestre 1 · Démo', 'Trimestre 2 · Démo', 'Trimestre 3 · Démo'];
  const subjects = ['Mathématiques', 'Français', 'Sciences', 'Histoire'];
  for (const [periodIndex, period] of periods.entries()) {
    const bulletinId = `demo-bulletin-${mahery.id}-${periodIndex + 1}`;
    if (db.bulletins.some((bulletin) => bulletin.id === bulletinId)) continue;
    const scores = [13.5 + periodIndex * 0.5, 14 + periodIndex * 0.5, 15 + periodIndex * 0.5, 13 + periodIndex * 0.5];
    const encrypted = encryption.encrypt(JSON.stringify({
      etablissement: 'Lycée d’application TeachMe (démo)',
      moyenneGenerale: Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10,
      redoublement: false,
      matieresNotes: scores.map((score, index) => `${subjects[index]} : ${score}/20`).join('\n'),
      appreciation: 'Progression régulière et implication active en séance.',
    }));
    db.bulletins.push({
      id: bulletinId,
      etudiantId: mahery.id,
      periode: period,
      encryptedPayload: encrypted.payload,
      fingerprint: encrypted.fingerprint,
      attachmentStorageKey: null,
      attachmentName: null,
      profileSummaryConsent: true,
      createdAt: new Date(now.getTime() - (periods.length - periodIndex) * 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  const maheryBadgeCode = 'demo-profile-quiz';
  if (!db.profileBadges.some((badge) => badge.userId === mahery.id && badge.code === maheryBadgeCode)) {
    db.profileBadges.push({
      id: `demo-badge-${mahery.id}-quiz`,
      userId: mahery.id,
      code: maheryBadgeCode,
      title: 'Curiosité en action',
      description: 'Badge fictif de réussite à un quiz.',
      category: 'QUIZ',
      earnedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  ensureDefaultLibraryFolders(db);
  const terminaleDemo = db.users.find((user) => user.identifiant.toLocaleLowerCase('fr') === 'demo.terminale');
  return { mahery, terminaleDemo };
}

function seedPublicAndClassCourses(db: TeachMeDatabase, admin: StoredUser, now: Date): void {
  const schoolYear = currentSchoolYear(now);
  const cm2 = db.classes.find((candidate) => candidate.nom === 'CM2') ?? db.classes[0];
  const troisieme = db.classes.find((candidate) => candidate.nom === '3e') ?? db.classes[1] ?? cm2;
  const terminale = db.classes.find((candidate) => candidate.nom === 'Terminale') ?? db.classes[db.classes.length - 1] ?? cm2;
  if (!cm2 || !troisieme || !terminale) return;

  addCourseIfMissing(db, {
    id: 'demo-course-public-fractions',
    titre: 'Comprendre les fractions et partages égaux',
    matiere: 'Mathématiques',
    classeId: cm2.id,
    classeNom: cm2.nom,
    anneeScolaire: schoolYear,
    typeRessource: 'LECON',
    chapitre: 'Nombres et calculs',
    description: 'Méthode visuelle pour comparer, simplifier et additionner des fractions simples pas à pas.',
    auteurNom: 'Équipe TeachMe',
    createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    isPublic: true,
    illustration: 'fractions',
    videoId: 'sCouWwl0wBw',
    videoCredit: 'Atelier pédagogique TeachMe',
  });

  addCourseIfMissing(db, {
    id: 'demo-course-public-equations',
    titre: 'Résoudre une équation du premier degré (Brevet 3e)',
    matiere: 'Mathématiques',
    classeId: troisieme.id,
    classeNom: troisieme.nom,
    anneeScolaire: schoolYear,
    typeRessource: 'LECON',
    chapitre: 'Calcul littéral',
    description: 'Étapes structurées, vérification de solution et mise en équation d’un problème concret.',
    auteurNom: 'Équipe TeachMe',
    createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    isPublic: true,
    illustration: 'equations',
  });

  addCourseIfMissing(db, {
    id: 'demo-course-public-mouvement',
    titre: 'Cinématique et lois de Newton (Terminale)',
    matiere: 'Physique-Chimie',
    classeId: terminale.id,
    classeNom: terminale.nom,
    anneeScolaire: schoolYear,
    typeRessource: 'LECON',
    chapitre: 'Mécanique',
    description: 'Bilan des forces, vecteur vitesse, vecteur accélération et trajectoire dans un repère.',
    auteurNom: 'Équipe TeachMe',
    createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    isPublic: true,
    illustration: 'mouvement',
  });

  addCourseIfMissing(db, {
    id: 'demo-course-terminale-suites',
    titre: 'Suites numériques et récurrence',
    matiere: 'Mathématiques',
    classeId: terminale.id,
    classeNom: terminale.nom,
    anneeScolaire: schoolYear,
    typeRessource: 'EXERCICE',
    chapitre: 'Analyse',
    description: 'Fiches d’exercices corrigés sur les suites arithmétiques, géométriques et le raisonnement par récurrence.',
    auteurNom: admin.nomComplet,
    createdAt: new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString(),
    isPublic: false,
    illustration: 'equations',
  });

  addCourseIfMissing(db, {
    id: 'demo-course-terminale-philo',
    titre: 'Méthodologie de la dissertation philosophique',
    matiere: 'Philosophie',
    classeId: terminale.id,
    classeNom: terminale.nom,
    anneeScolaire: schoolYear,
    typeRessource: 'EXAMEN',
    chapitre: 'Méthodologie',
    description: 'Analyser le sujet, construire une problématique rigoureuse et rédiger des transitions claires.',
    auteurNom: admin.nomComplet,
    createdAt: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(),
    isPublic: false,
  });
}

function seedAdditionalLiveAndAssessments(
  db: TeachMeDatabase,
  admin: StoredUser,
  mahery: StoredUser,
  terminaleDemo: StoredUser | undefined,
  now: Date,
  nowIso: string,
): void {
  const terminale = db.classes.find((candidate) => candidate.nom === 'Terminale') ?? db.classes[db.classes.length - 1];
  if (!terminale) return;

  const participantIds = [mahery.id, terminaleDemo?.id].filter((id): id is string => Boolean(id));
  if (!db.sessions.some((session) => session.id === 'demo-live-terminale')) {
    db.sessions.push({
      id: 'demo-live-terminale',
      animateurId: admin.id,
      classeId: terminale.id,
      classeIds: [terminale.id],
      matiere: 'Mathématiques',
      theme: 'Préparation Bac · Nombres complexes et suites',
      dateHeure: new Date(now.getTime() - 5 * 60 * 1000).toISOString(),
      dateFin: new Date(now.getTime() + 90 * 60 * 1000).toISOString(),
      dureeMinutes: 95,
      nbPlaces: 10,
      statut: 'EN_COURS',
      inscritsIds: participantIds,
      selectionnesIds: participantIds,
      createdAt: nowIso,
    });
  }

  const completedSessionId = 'demo-session-completed';
  if (!db.sessions.some((session) => session.id === completedSessionId)) {
    db.sessions.push({
      id: completedSessionId,
      animateurId: admin.id,
      classeId: terminale.id,
      classeIds: [terminale.id],
      matiere: 'Physique-Chimie',
      theme: 'Révision mécanique et énergie mécanique',
      dateHeure: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
      dateFin: new Date(now.getTime() - 47 * 60 * 60 * 1000).toISOString(),
      dureeMinutes: 60,
      nbPlaces: 10,
      statut: 'TERMINEE',
      inscritsIds: participantIds,
      selectionnesIds: participantIds,
      createdAt: new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString(),
    });
  }

  if (!db.feedbacks.some((feedback) => feedback.sessionId === completedSessionId && feedback.auteurId === mahery.id)) {
    db.feedbacks.push({
      id: 'demo-feedback-mahery-1',
      sessionId: completedSessionId,
      auteurId: mahery.id,
      auteurNom: mahery.nomComplet,
      animateurId: admin.id,
      note: 5,
      commentaire: 'Explications très claires sur le théorème de l’énergie cinétique.',
      createdAt: new Date(now.getTime() - 46 * 60 * 60 * 1000).toISOString(),
    });
  }

  const assessmentId = 'demo-assessment-terminale-maths';
  if (!db.assessments.some((assessment) => assessment.id === assessmentId)) {
    const assessment: StoredAssessment = {
      id: assessmentId,
      classeId: terminale.id,
      titre: 'Évaluation rapide · Suites et limites',
      matiere: 'Mathématiques',
      consigne: 'Répondez aux trois questions de vérification rapide ci-dessous.',
      startsAt: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
      endsAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      questions: [
        {
          enonce: 'Quelle est la raison r de la suite arithmétique 3, 7, 11, 15 ?',
          options: ['2', '3', '4', '5'],
          correctIndex: 2,
        },
        {
          enonce: 'Si q = 0,5 pour une suite géométrique de premier terme positif, quelle est sa limite quand n tend vers +∞ ?',
          options: ['+∞', '1', '0,5', '0'],
          correctIndex: 3,
        },
      ],
      attempts: [],
      createdAt: nowIso,
    };
    db.assessments.push(assessment);
  }
}

async function seedLibraryNotesAndCommunity(
  db: TeachMeDatabase,
  mahery: StoredUser,
  terminaleDemo: StoredUser | undefined,
  fileStorage: FileStorage,
  nowIso: string,
): Promise<void> {
  const maheryNoteId = 'demo-res-mahery-complexes';
  if (!db.resources.some((resource) => resource.id === maheryNoteId)) {
    const content = [
      'Fiche de révision — Nombres complexes (Terminale)',
      '',
      '1. Forme algébrique : z = a + ib avec a, b réels et i² = -1.',
      '2. Module : |z| = sqrt(a² + b²).',
      '3. Forme trigonométrique : z = r(cos θ + i sin θ).',
      '4. Formule de Moivre : (cos θ + i sin θ)^n = cos(nθ) + i sin(nθ).',
    ].join('\n');
    const buffer = Buffer.from(content, 'utf8');
    const storageKey = await fileStorage.put(buffer, '.txt');
    const maheryFolder = db.libraryFolders.find(
      (folder) => folder.ownerId === mahery.id && !folder.isRoot && folder.defaultKey === 'lessons',
    ) ?? db.libraryFolders.find((folder) => folder.ownerId === mahery.id && !folder.isRoot);
    db.resources.push({
      id: maheryNoteId,
      titre: 'Fiche Nombres complexes',
      matiere: 'Mathématiques',
      type: 'NOTE',
      fileName: 'fiche-nombres-complexes.txt',
      mimeType: 'text/plain; charset=utf-8',
      sizeBytes: buffer.byteLength,
      ownerId: mahery.id,
      visibility: terminaleDemo ? 'SHARED_WITH_USERS' : 'PRIVATE',
      sharedWithIds: terminaleDemo ? [terminaleDemo.id] : [],
      folderId: maheryFolder?.id ?? null,
      driveFileId: null,
      courseId: null,
      storageKey,
      createdAt: nowIso,
    });
  }

  const sharedNoteId = 'demo-res-shared-terminale-philo';
  if (terminaleDemo && !db.resources.some((resource) => resource.id === sharedNoteId)) {
    const content = [
      'Plan type de dissertation — Philosophie',
      '',
      'Introduction : accroche, définition des termes, problématique, annonce du plan.',
      'Développement : 3 parties argumentées avec exemples précis.',
      'Conclusion : bilan nuancé et réponse claire à la problématique.',
    ].join('\n');
    const buffer = Buffer.from(content, 'utf8');
    const storageKey = await fileStorage.put(buffer, '.txt');
    const ownerFolder = db.libraryFolders.find(
      (folder) => folder.ownerId === terminaleDemo.id && !folder.isRoot && folder.defaultKey === 'livres',
    ) ?? db.libraryFolders.find((folder) => folder.ownerId === terminaleDemo.id && !folder.isRoot);
    db.resources.push({
      id: sharedNoteId,
      titre: 'Méthode dissertation Philosophie',
      matiere: 'Philosophie',
      type: 'NOTE',
      fileName: 'methode-dissertation-philo.txt',
      mimeType: 'text/plain; charset=utf-8',
      sizeBytes: buffer.byteLength,
      ownerId: terminaleDemo.id,
      visibility: 'SHARED_WITH_USERS',
      sharedWithIds: [mahery.id],
      folderId: ownerFolder?.id ?? null,
      driveFileId: null,
      courseId: null,
      storageKey,
      createdAt: nowIso,
    });
  }

  const maheryGroup = db.classGroups.find((group) => group.memberIds.includes(mahery.id));
  if (maheryGroup && !db.communityPosts.some((post) => post.id === 'demo-post-terminale-entraide')) {
    db.communityPosts.push({
      id: 'demo-post-terminale-entraide',
      groupId: maheryGroup.id,
      authorId: mahery.id,
      content: 'Bonjour la classe ! J’ai partagé ma fiche sur les nombres complexes dans la bibliothèque pour préparer la séance de révision.',
      createdAt: nowIso,
      likedByIds: terminaleDemo ? [terminaleDemo.id] : [],
      comments: [],
    });
  }
}

export async function runDemoDatabaseSeed(deps: {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
}): Promise<LocalDemoSeedSummary> {
  const { store, hasher, encryption, fileStorage } = deps;
  const now = new Date();
  const nowIso = now.toISOString();
  const [adminPasswordHash, studentPasswordHash, maheryPasswordHash] = await Promise.all([
    hasher.hash(DEFAULT_LOCAL_ADMIN_PASSWORD),
    hasher.hash(DEFAULT_LOCAL_STUDENT_PASSWORD),
    hasher.hash(DEFAULT_MAHERY_PASSWORD),
  ]);

  return store.update(async (db) => {
    const { admin, schoolClasses, createdStudents } = seedDemoUsers(
      db,
      now,
      nowIso,
      adminPasswordHash,
      studentPasswordHash,
    );
    const { mahery, terminaleDemo } = seedAdditionalMockAccounts(
      db,
      now,
      nowIso,
      studentPasswordHash,
      maheryPasswordHash,
      encryption,
    );
    const liveTestParticipants = seedDemoLiveSession(db, admin, schoolClasses, now, nowIso);
    seedDemoElections(db, now);
    const curriculumResources = seedDemoCurriculum(db, admin, now);
    seedDemoLearningData(db, now, encryption);
    seedDemoContent(db, admin, schoolClasses, now, nowIso);
    seedPublicAndClassCourses(db, admin, now);
    seedAdditionalLiveAndAssessments(db, admin, mahery, terminaleDemo, now, nowIso);
    await seedLibraryNotesAndCommunity(db, mahery, terminaleDemo, fileStorage, nowIso);

    return {
      createdStudents,
      totalDemoStudents: db.users.filter((user) => user.role !== 'SUPERADMIN').length,
      totalCourses: db.courses.length,
      totalResources: db.resources.length,
      totalSessions: db.sessions.length,
      totalPublications: db.globalPublications.length,
      curriculumResources,
      liveTestParticipants,
    };
  });
}
