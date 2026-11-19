import type { Course } from '@teachme/shared';
import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import { seedDemoContent } from '../../seedDemoContent.js';
import { seedDemoLearningData } from '../../seedDemoLearningData.js';
import { seedDemoLiveSession } from '../../seedDemoLiveSession.js';
import { seedDemoUsers } from '../../seedDemoUsers.js';
import {
  assignStudentToClassGroup,
  ensureDefaultLibraryFolders,
  type DataStore,
  type StoredUser,
  type TeachMeDatabase,
} from './jsonStore.js';

export type LocalDemoSeedResult = {
  createdStudents: number;
  totalDemoStudents: number;
  totalCourses: number;
  totalSessions: number;
  totalPublications: number;
  liveTestParticipants: string[];
};

function addUserIfMissing(db: TeachMeDatabase, user: StoredUser, now: Date): StoredUser {
  const existing = db.users.find(
    (candidate) => candidate.identifiant.toLocaleLowerCase('fr') === user.identifiant.toLocaleLowerCase('fr'),
  );
  if (existing) return existing;
  db.users.push(user);
  assignStudentToClassGroup(db, user, now);
  return user;
}

function addCourseIfMissing(db: TeachMeDatabase, course: Course): void {
  if (!db.courses.some((candidate) => candidate.id === course.id)) {
    db.courses.push(course);
  }
}

export async function runDemoDatabaseSeed(deps: {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage?: FileStorage;
  adminPassword?: string;
  studentPassword?: string;
  maheryPassword?: string;
}): Promise<LocalDemoSeedResult> {
  const adminPassword = deps.adminPassword ?? process.env.DEMO_ADMIN_PASSWORD ?? 'TeachMe_Admin!2026';
  const studentPassword = deps.studentPassword ?? process.env.DEMO_STUDENT_PASSWORD ?? 'TeachMe_Eleve!2026';
  const maheryPassword = deps.maheryPassword ?? 'Mahery123456789';

  const now = new Date();
  const nowIso = now.toISOString();

  const [adminPasswordHash, studentPasswordHash, maheryPasswordHash] = await Promise.all([
    deps.hasher.hash(adminPassword),
    deps.hasher.hash(studentPassword),
    deps.hasher.hash(maheryPassword),
  ]);

  const sampleNotes: Array<{
    id: string;
    ownerId: string;
    titre: string;
    matiere: string;
    fileName: string;
    folderKey: string;
    courseId: string | null;
    sharedWithIds: string[];
    content: string;
  }> = [
    {
      id: 'demo-resource-mahery-maths',
      ownerId: 'demo-student-mahery-raza',
      titre: 'Fiche révision : Nombres complexes & suites',
      matiere: 'Mathématiques',
      fileName: 'fiche-nombres-complexes.txt',
      folderKey: 'cours',
      courseId: 'demo-course-public-terminale-maths',
      sharedWithIds: ['demo-student-named-3'],
      content:
        'Synthèse Terminale — Nombres complexes\n' +
        '1. Forme algébrique z = a + ib, module |z| = sqrt(a^2 + b^2).\n' +
        '2. Forme trigonométrique z = r(cos θ + i sin θ).\n' +
        '3. Formule de Moivre et racines n-ièmes pour les exercices du Bac.\n',
    },
    {
      id: 'demo-resource-terminale-physique',
      ownerId: 'demo-student-named-3',
      titre: 'Exercices corrigés : Lois de Newton',
      matiere: 'Physique-Chimie',
      fileName: 'exercices-lois-newton.txt',
      folderKey: 'exercices',
      courseId: 'demo-course-class-terminale-physique',
      sharedWithIds: ['demo-student-mahery-raza'],
      content:
        'Série d’entraînement Terminale — Mécanique\n' +
        'Exercice 1 : Bilan des forces sur un plan incliné.\n' +
        'Exercice 2 : Application de la deuxième loi de Newton (ΣF = m·a).\n',
    },
    {
      id: 'demo-resource-admin-guide',
      ownerId: 'demo-admin-local',
      titre: 'Guide d’accueil des bénévoles TeachMe',
      matiere: 'Méthodologie',
      fileName: 'guide-benevoles-teachme.txt',
      folderKey: 'documents',
      courseId: null,
      sharedWithIds: [],
      content:
        'Guide pratique ONG Les Enfants du Soleil Madagascar\n' +
        '- Préparer une session Live de 45 à 60 minutes.\n' +
        '- Encourager la participation et le partage d’exercices.\n',
    },
  ];

  const storageKeys = new Map<string, { storageKey: string; sizeBytes: number }>();
  if (deps.fileStorage) {
    const existingDb = await deps.store.read();
    for (const note of sampleNotes) {
      if (existingDb.resources.some((resource) => resource.id === note.id)) continue;
      const buffer = Buffer.from(note.content, 'utf8');
      const storageKey = await deps.fileStorage.put(buffer, '.txt');
      storageKeys.set(note.id, { storageKey, sizeBytes: buffer.byteLength });
    }
  }

  return deps.store.update((db) => {
    const { admin, schoolClasses, createdStudents } = seedDemoUsers(
      db,
      now,
      nowIso,
      adminPasswordHash,
      studentPasswordHash,
    );

    const terminaleClass = schoolClasses.find((c) => c.nom === 'Terminale') ?? schoolClasses.at(-1)!;
    const college3eClass = schoolClasses.find((c) => c.nom === '3e') ?? schoolClasses[0]!;
    const cm2Class = schoolClasses.find((c) => c.nom === 'CM2') ?? schoolClasses[0]!;

    const maheryUser = addUserIfMissing(
      db,
      {
        id: 'demo-student-mahery-raza',
        identifiant: 'mahery.raza',
        emailFoyer: 'mahery.raza@example.test',
        nomComplet: 'Mahery Raza',
        passwordHash: maheryPasswordHash,
        role: 'ETUDIANT_BENEFICIAIRE',
        statut: 'VALIDE',
        classeId: terminaleClass.id,
        bio: 'Élève bénéficiaire en Terminale · Préparation Bac et entraide mathématiques.',
        avatarId: 5,
        createdAt: nowIso,
        emailVerifiedAt: nowIso,
        requiresPasswordSetup: false,
        requiresEmailVerification: false,
      },
      now,
    );

    addUserIfMissing(
      db,
      {
        id: 'demo-student-pending-1',
        identifiant: 'aina.pending',
        emailFoyer: 'aina.pending@example.test',
        nomComplet: 'Aina Rakoto (En attente)',
        passwordHash: studentPasswordHash,
        role: 'ETUDIANT_EXTERNE',
        statut: 'EN_ATTENTE',
        classeId: college3eClass.id,
        bio: 'Compte test en attente de validation par l’équipe ONG.',
        avatarId: 9,
        createdAt: nowIso,
        emailVerifiedAt: nowIso,
        requiresPasswordSetup: false,
        requiresEmailVerification: false,
      },
      now,
    );

    ensureDefaultLibraryFolders(db);

    const liveTestParticipants = seedDemoLiveSession(db, admin, schoolClasses, now, nowIso);
    seedDemoLearningData(db, now, deps.encryption);
    seedDemoContent(db, admin, schoolClasses, now, nowIso);

    // Bulletins et badges fictifs dédiés à mahery.raza
    const maheryPeriods = ['Trimestre 1 · Démo', 'Trimestre 2 · Démo', 'Trimestre 3 · Démo'];
    const maherySubjects = ['Mathématiques', 'Physique-Chimie', 'Français', 'Histoire'];
    for (const [periodIndex, period] of maheryPeriods.entries()) {
      const bulletinId = `demo-bulletin-${maheryUser.id}-${periodIndex + 1}`;
      if (!db.bulletins.some((bulletin) => bulletin.id === bulletinId)) {
        const scores = maherySubjects.map((_, subjectIndex) =>
          Math.min(20, 12.5 + periodIndex * 1.0 + ((subjectIndex * 2) % 3) * 0.5),
        );
        const encrypted = deps.encryption.encrypt(
          JSON.stringify({
            etablissement: 'Lycée partenaire · Les Enfants du Soleil',
            moyenneGenerale: scores.reduce((sum, score) => sum + score, 0) / scores.length,
            redoublement: false,
            matieresNotes: scores.map((score, i) => `${maherySubjects[i]} : ${score}/20`).join('\n'),
            appreciation: 'Progression régulière et implication active dans les séances d’entraide.',
          }),
        );
        db.bulletins.push({
          id: bulletinId,
          etudiantId: maheryUser.id,
          periode: period,
          encryptedPayload: encrypted.payload,
          fingerprint: encrypted.fingerprint,
          attachmentStorageKey: null,
          attachmentName: null,
          profileSummaryConsent: true,
          createdAt: new Date(now.getTime() - (maheryPeriods.length - periodIndex) * 30 * 24 * 60 * 60 * 1000).toISOString(),
        });
      }
    }

    if (!db.profileBadges.some((badge) => badge.userId === maheryUser.id && badge.code === 'demo-profile-quiz')) {
      db.profileBadges.push({
        id: `demo-badge-${maheryUser.id}-quiz`,
        userId: maheryUser.id,
        code: 'demo-profile-quiz',
        title: 'Curiosité en action',
        description: 'Badge fictif de réussite à un quiz.',
        category: 'QUIZ',
        earnedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    // Deuxième salle Live active en Terminale pour mahery.raza et demo.terminale
    const demoTerminaleUser = db.users.find((user) => user.identifiant === 'demo.terminale');
    const terminaleLiveId = 'demo-live-terminale';
    if (!db.sessions.some((session) => session.id === terminaleLiveId)) {
      const terminaleParticipants = [maheryUser.id, ...(demoTerminaleUser ? [demoTerminaleUser.id] : [])];
      db.sessions.push({
        id: terminaleLiveId,
        animateurId: admin.id,
        classeId: terminaleClass.id,
        classeIds: [terminaleClass.id],
        matiere: 'Mathématiques',
        theme: 'Atelier Live Terminale — Nombres complexes & annales',
        dateHeure: new Date(now.getTime() - 10 * 60 * 1000).toISOString(),
        dateFin: new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(),
        dureeMinutes: 130,
        nbPlaces: 8,
        statut: 'EN_COURS',
        inscritsIds: terminaleParticipants,
        selectionnesIds: terminaleParticipants,
        createdAt: nowIso,
      });
    }

    // Session terminée avec avis pour illustrer la notation et les retours
    const finishedSessionId = 'demo-session-finished-fr';
    if (!db.sessions.some((session) => session.id === finishedSessionId)) {
      const participants = [maheryUser.id, ...(demoTerminaleUser ? [demoTerminaleUser.id] : [])];
      db.sessions.push({
        id: finishedSessionId,
        animateurId: demoTerminaleUser?.id ?? admin.id,
        classeId: terminaleClass.id,
        classeIds: [terminaleClass.id],
        matiere: 'Français',
        theme: 'Méthodologie de la dissertation — Séance corrigée',
        dateHeure: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
        dateFin: new Date(now.getTime() - 47 * 60 * 60 * 1000).toISOString(),
        dureeMinutes: 60,
        nbPlaces: 6,
        statut: 'TERMINEE',
        inscritsIds: participants,
        selectionnesIds: participants,
        createdAt: new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString(),
      });
      if (!db.feedbacks.some((fb) => fb.id === 'demo-feedback-1')) {
        db.feedbacks.push({
          id: 'demo-feedback-1',
          sessionId: finishedSessionId,
          auteurId: maheryUser.id,
          auteurNom: maheryUser.nomComplet,
          animateurId: demoTerminaleUser?.id ?? admin.id,
          note: 5,
          commentaire: 'Explications claires sur la problématique et les exemples du plan.',
          createdAt: new Date(now.getTime() - 46 * 60 * 60 * 1000).toISOString(),
        });
      }
    }

    // S'assurer que la session Terminale à venir a déjà des inscrits pour tester le tirage
    const upcomingTerminaleSession = db.sessions.find((session) => session.id === `demo-session-${terminaleClass.id}`);
    if (upcomingTerminaleSession && upcomingTerminaleSession.inscritsIds.length === 0) {
      upcomingTerminaleSession.inscritsIds = [maheryUser.id, ...(demoTerminaleUser ? [demoTerminaleUser.id] : [])];
    }

    // Cours publics (page d'accueil, catalogue /cours, lecteur /cours/:id) et cours privés par classe
    addCourseIfMissing(db, {
      id: 'demo-course-public-cm2-fractions',
      titre: 'Comprendre les fractions au quotidien',
      matiere: 'Mathématiques',
      classeId: cm2Class.id,
      classeNom: cm2Class.nom,
      description: 'Découvrir les fractions simples, comparer deux parts et résoudre des problèmes concrets pas à pas.',
      auteurNom: 'Équipe TeachMe',
      createdAt: nowIso,
      isPublic: true,
      videoId: 'sCouWwl0wBw',
      videoCredit: 'Équipe pédagogique TeachMe',
      illustration: 'fractions',
    });
    addCourseIfMissing(db, {
      id: 'demo-course-public-3e-equations',
      titre: 'Résoudre une équation du premier degré',
      matiere: 'Mathématiques',
      classeId: college3eClass.id,
      classeNom: college3eClass.nom,
      description: 'Méthode guidée pour isoler l’inconnue, vérifier sa solution et mettre un énoncé en équation pour le Brevet.',
      auteurNom: 'Équipe TeachMe',
      createdAt: nowIso,
      isPublic: true,
      videoId: 'sCouWwl0wBw',
      videoCredit: 'Équipe pédagogique TeachMe',
      illustration: 'equations',
    });
    addCourseIfMissing(db, {
      id: 'demo-course-public-terminale-maths',
      titre: 'Nombres complexes et géométrie du plan',
      matiere: 'Mathématiques',
      classeId: terminaleClass.id,
      classeNom: terminaleClass.nom,
      description: 'Module, argument, forme trigonométrique et applications aux exercices types du Baccalauréat.',
      auteurNom: 'Équipe TeachMe',
      createdAt: nowIso,
      isPublic: true,
      videoId: 'sCouWwl0wBw',
      videoCredit: 'Équipe pédagogique TeachMe',
      illustration: 'mouvement',
    });
    addCourseIfMissing(db, {
      id: 'demo-course-class-terminale-physique',
      titre: 'Mécanique newtonienne et lois de Kepler',
      matiere: 'Physique-Chimie',
      classeId: terminaleClass.id,
      classeNom: terminaleClass.nom,
      description: 'Bilan des forces, deuxième loi de Newton et étude des satellites en orbite circulaire.',
      auteurNom: demoTerminaleUser?.nomComplet ?? admin.nomComplet,
      createdAt: nowIso,
      isPublic: false,
    });
    addCourseIfMissing(db, {
      id: 'demo-course-class-3e-svt',
      titre: 'Génétique et transmission des caractères',
      matiere: 'SVT',
      classeId: college3eClass.id,
      classeNom: college3eClass.nom,
      description: 'Chromosomes, allèles et exercices guidés pour préparer les épreuves de 3e.',
      auteurNom: admin.nomComplet,
      createdAt: nowIso,
      isPublic: false,
    });

    // Ressources de bibliothèque avec de vrais fichiers locaux
    for (const note of sampleNotes) {
      if (db.resources.some((resource) => resource.id === note.id)) continue;
      const stored = storageKeys.get(note.id);
      if (!stored) continue;
      const folder = db.libraryFolders.find(
        (candidate) =>
          candidate.ownerId === note.ownerId &&
          candidate.nom.toLocaleLowerCase('fr') === note.folderKey,
      );
      db.resources.push({
        id: note.id,
        titre: note.titre,
        matiere: note.matiere,
        type: 'NOTE',
        fileName: note.fileName,
        mimeType: 'text/plain; charset=utf-8',
        sizeBytes: stored.sizeBytes,
        ownerId: note.ownerId,
        sharedWithIds: note.sharedWithIds,
        folderId: folder?.id ?? null,
        courseId: note.courseId,
        storageKey: stored.storageKey,
        createdAt: nowIso,
      });
    }

    // Message d'entraide initial dans le groupe de mahery.raza
    const maheryGroup = db.classGroups.find((group) => group.memberIds.includes(maheryUser.id));
    if (maheryGroup && !db.communityPosts.some((post) => post.id === `demo-post-${maheryGroup.id}`)) {
      db.communityPosts.push({
        id: `demo-post-${maheryGroup.id}`,
        groupId: maheryGroup.id,
        authorId: maheryUser.id,
        content: 'Bonjour à toute la classe ! Qui souhaite réviser les nombres complexes et les annales avant la session Live de cette semaine ?',
        likedByIds: demoTerminaleUser ? [demoTerminaleUser.id] : [],
        comments: demoTerminaleUser
          ? [
              {
                id: 'demo-comment-1',
                authorId: demoTerminaleUser.id,
                content: 'Présent ! J’ai partagé une fiche d’exercices de physique dans la bibliothèque.',
                createdAt: nowIso,
              },
            ]
          : [],
        createdAt: nowIso,
      });
    }

    const demoStudents = db.users.filter((user) => user.identifiant.startsWith('demo.') && user.role !== 'SUPERADMIN');
    return {
      createdStudents,
      totalDemoStudents: demoStudents.length,
      totalCourses: db.courses.length,
      totalSessions: db.sessions.length,
      totalPublications: db.globalPublications.length,
      liveTestParticipants: [...liveTestParticipants, 'mahery.raza', 'demo.terminale'],
    };
  });
}
