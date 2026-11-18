import dotenv from 'dotenv';
import { loadConfig } from './server/config.js';
import { createAesGcmEncryption, createPasswordHasher } from './server/security/crypto.js';
import {
  assignStudentToClassGroup,
  ensureDefaultLibraryFolders,
  ensureDefaultSchoolClasses,
  type StoredUser,
  type TeachMeDatabase,
} from './server/store/jsonStore.js';
import { createPrismaDataStore } from './server/store/prismaStore.js';

dotenv.config({ quiet: true });

const DEMO_ADMIN_USERNAME = 'demo.admin';
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? 'TeachMe_Admin!2026';
const DEMO_STUDENT_PASSWORD = process.env.DEMO_STUDENT_PASSWORD ?? 'TeachMe_Eleve!2026';
const STUDENT_COUNT = 1000;

function assertLocalDatabase(databaseUrl: string, nodeEnv: string): void {
  const { hostname, protocol } = new URL(databaseUrl);
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
  const isLocal = localHosts.has(hostname);
  if (
    nodeEnv === 'production' ||
    !['postgres:', 'postgresql:'].includes(protocol) ||
    (!isLocal && (nodeEnv !== 'development' || process.env.ALLOW_REMOTE_DEMO_SEED !== 'true'))
  ) {
    throw new Error('Le seed distant exige ALLOW_REMOTE_DEMO_SEED=true et NODE_ENV=development ; il est interdit en production.');
  }
  if (!isLocal && (!process.env.DEMO_ADMIN_PASSWORD || process.env.DEMO_ADMIN_PASSWORD.length < 20)) {
    throw new Error('Pour un seed distant, définissez DEMO_ADMIN_PASSWORD avec au moins 20 caractères.');
  }
}

function addPublication(
  db: TeachMeDatabase,
  publication: TeachMeDatabase['globalPublications'][number],
): void {
  const existing = db.globalPublications.find((candidate) => candidate.id === publication.id);
  if (!existing) {
    db.globalPublications.push(publication);
    return;
  }
  existing.imageKey ??= publication.imageKey;
  existing.videoId ??= publication.videoId;
}

async function seedDemoData(): Promise<void> {
  const config = loadConfig(process.env);
  assertLocalDatabase(config.databaseUrl, config.nodeEnv);
  const store = await createPrismaDataStore({ databaseUrl: config.databaseUrl });
  const hasher = createPasswordHasher();
  const encryption = createAesGcmEncryption(config.bulletinKeyBase64);

  try {
    const now = new Date();
    const nowIso = now.toISOString();
    const [adminPasswordHash, studentPasswordHash] = await Promise.all([
      hasher.hash(DEMO_ADMIN_PASSWORD),
      hasher.hash(DEMO_STUDENT_PASSWORD),
    ]);

    const result = await store.update((db) => {
      ensureDefaultSchoolClasses(db);
      let admin = db.users.find(
        (user) => user.identifiant.toLocaleLowerCase('fr') === DEMO_ADMIN_USERNAME,
      );
      if (admin && admin.role !== 'SUPERADMIN') {
        throw new Error(`L’identifiant ${DEMO_ADMIN_USERNAME} existe déjà sans le rôle superadmin.`);
      }
      if (!admin) {
        const adminEmail = 'demo.admin@example.test';
        if (db.users.some((user) => user.emailFoyer.toLocaleLowerCase('fr') === adminEmail)) {
          throw new Error('L’adresse email réservée au compte demo.admin est déjà utilisée.');
        }
        admin = {
          id: 'demo-admin-local',
          identifiant: DEMO_ADMIN_USERNAME,
          emailFoyer: adminEmail,
          nomComplet: 'Administration TeachMe (démo)',
          passwordHash: adminPasswordHash,
          role: 'SUPERADMIN',
          statut: 'VALIDE',
          classeId: null,
          bio: '',
          avatarId: 0,
          createdAt: nowIso,
          emailVerifiedAt: nowIso,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        db.users.push(admin);
      }

      const schoolClasses = [...db.classes];
      if (schoolClasses.length === 0) {
        throw new Error('Aucune classe disponible pour le seed de démonstration.');
      }
      const namedDemoStudents = [
        { identifiant: 'demo.cm2', nomComplet: 'Élève Démo CM2', classeNom: 'CM2', avatarId: 3 },
        { identifiant: 'demo.3e', nomComplet: 'Élève Démo 3e', classeNom: '3e', avatarId: 7 },
        { identifiant: 'demo.terminale', nomComplet: 'Élève Démo Terminale', classeNom: 'Terminale', avatarId: 11 },
      ];
      const existingUsernames = new Set(
        db.users.map((user) => user.identifiant.toLocaleLowerCase('fr')),
      );
      let createdStudents = 0;

      for (const [index, demoStudent] of namedDemoStudents.entries()) {
        if (existingUsernames.has(demoStudent.identifiant)) continue;
        const schoolClass = schoolClasses.find((candidate) => candidate.nom === demoStudent.classeNom);
        if (!schoolClass) {
          throw new Error(`Classe ${demoStudent.classeNom} introuvable pour le compte de démonstration.`);
        }
        const email = `${demoStudent.identifiant}@example.test`;
        if (db.users.some((user) => user.emailFoyer.toLocaleLowerCase('fr') === email)) {
          throw new Error(`L’adresse email réservée à ${demoStudent.identifiant} est déjà utilisée.`);
        }
        const user: StoredUser = {
          id: `demo-student-named-${index + 1}`,
          identifiant: demoStudent.identifiant,
          emailFoyer: email,
          nomComplet: demoStudent.nomComplet,
          passwordHash: studentPasswordHash,
          role: 'ETUDIANT_EXTERNE',
          statut: 'VALIDE',
          classeId: schoolClass.id,
          bio: 'Compte fictif pour les démonstrations TeachMe.',
          avatarId: demoStudent.avatarId,
          createdAt: nowIso,
          emailVerifiedAt: nowIso,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        db.users.push(user);
        assignStudentToClassGroup(db, user, now);
        existingUsernames.add(demoStudent.identifiant);
        createdStudents += 1;
      }

      for (let index = 1; index <= STUDENT_COUNT; index += 1) {
        const identifiant = `demo.etudiant${String(index).padStart(4, '0')}`;
        if (existingUsernames.has(identifiant)) continue;
        const schoolClass = schoolClasses[(index - 1) % schoolClasses.length];
        if (!schoolClass) continue;

        const user: StoredUser = {
          id: `demo-student-${String(index).padStart(4, '0')}`,
          identifiant,
          emailFoyer: `${identifiant}@example.test`,
          nomComplet: `Élève Démo ${String(index).padStart(4, '0')}`,
          passwordHash: studentPasswordHash,
          role: 'ETUDIANT_EXTERNE',
          statut: 'VALIDE',
          classeId: schoolClass.id,
          bio: '',
          avatarId: (index + 3) % 24,
          createdAt: nowIso,
          emailVerifiedAt: nowIso,
          requiresPasswordSetup: false,
          requiresEmailVerification: false,
        };
        db.users.push(user);
        assignStudentToClassGroup(db, user, now);
        existingUsernames.add(identifiant);
        createdStudents += 1;
      }

      ensureDefaultLibraryFolders(db);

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

      const demoGradePeriods = ['Trimestre 1 · Démo', 'Trimestre 2 · Démo', 'Trimestre 3 · Démo'];
      const demoSubjects = ['Mathématiques', 'Français', 'Sciences', 'Histoire'];
      const demoBadgeDefinitions = [
        { category: 'QUIZ', title: 'Curiosité en action', description: 'Badge fictif de réussite à un quiz.' },
        { category: 'CONCOURS', title: 'Esprit de compétition', description: 'Badge fictif de participation à un concours.' },
        { category: 'EVENEMENT', title: 'Rencontre découverte', description: 'Badge fictif d’inscription à un événement.' },
        { category: 'ELECTION', title: 'Voix de la classe', description: 'Badge fictif de vie de classe.' },
      ] as const;
      const demoStudents = db.users
        .filter((user) => user.identifiant.startsWith('demo.') && user.role !== 'SUPERADMIN')
        .sort((left, right) => left.identifiant.localeCompare(right.identifiant));
      db.profileBadges ??= [];

      for (const [studentIndex, student] of demoStudents.entries()) {
        student.avatarId ??= studentIndex % 24;
        for (const [periodIndex, period] of demoGradePeriods.entries()) {
          const bulletinId = `demo-bulletin-${student.id}-${periodIndex + 1}`;
          if (db.bulletins.some((bulletin) => bulletin.id === bulletinId)) continue;
          const scores = demoSubjects.map((_, subjectIndex) => {
            const subjectVariation = ((studentIndex + subjectIndex * 3) % 5) - 2;
            const score = 8 + (studentIndex % 8) + periodIndex * 1.5 + subjectVariation;
            return Math.max(0, Math.min(20, Math.round(score * 10) / 10));
          });
          const encrypted = encryption.encrypt(JSON.stringify({
            etablissement: 'Établissement de démonstration',
            moyenneGenerale: scores.reduce((sum, score) => sum + score, 0) / scores.length,
            redoublement: false,
            matieresNotes: scores
              .map((score, index) => `${demoSubjects[index]} : ${score}/20`)
              .join('\n'),
            appreciation: 'Données fictives destinées à la démonstration.',
          }));
          db.bulletins.push({
            id: bulletinId,
            etudiantId: student.id,
            periode: period,
            encryptedPayload: encrypted.payload,
            fingerprint: encrypted.fingerprint,
            attachmentStorageKey: null,
            attachmentName: null,
            profileSummaryConsent: true,
            createdAt: new Date(now.getTime() - (demoGradePeriods.length - periodIndex) * 30 * 24 * 60 * 60 * 1000).toISOString(),
          });
        }

        const badgeCount = 2 + (studentIndex % 3);
        for (let badgeOffset = 0; badgeOffset < badgeCount; badgeOffset += 1) {
          const definition = demoBadgeDefinitions[(studentIndex + badgeOffset) % demoBadgeDefinitions.length];
          if (!definition) continue;
          const code = `demo-profile-${definition.category.toLocaleLowerCase('fr')}`;
          if (db.profileBadges.some((badge) => badge.userId === student.id && badge.code === code)) continue;
          db.profileBadges.push({
            id: `demo-badge-${student.id}-${definition.category.toLocaleLowerCase('fr')}`,
            userId: student.id,
            code,
            title: definition.title,
            description: definition.description,
            category: definition.category,
            earnedAt: new Date(now.getTime() - (badgeOffset + 1) * 35 * 24 * 60 * 60 * 1000).toISOString(),
          });
        }
      }

      for (const [index, schoolClass] of schoolClasses.entries()) {
        const sessionId = `demo-session-${schoolClass.id}`;
        if (db.sessions.some((session) => session.id === sessionId)) continue;
        const sessionStart = new Date(now.getTime() + (index + 1) * 24 * 60 * 60 * 1000);
        sessionStart.setHours(15, 0, 0, 0);
        const sessionEnd = new Date(sessionStart.getTime() + 60 * 60 * 1000);
        db.sessions.push({
          id: sessionId,
          animateurId: admin.id,
          classeId: schoolClass.id,
          classeIds: [schoolClass.id],
          matiere: index % 2 === 0 ? 'Mathématiques' : 'Français',
          theme: `Session de démonstration · ${schoolClass.nom}`,
          dateHeure: sessionStart.toISOString(),
          dateFin: sessionEnd.toISOString(),
          dureeMinutes: 60,
          nbPlaces: 10,
          statut: 'OUVERTE',
          inscritsIds: [],
          selectionnesIds: [],
          createdAt: nowIso,
        });
      }

      addPublication(db, {
        id: 'demo-publication-announcement',
        authorId: admin.id,
        type: 'ANNONCE',
        titre: 'Bienvenue dans les actualités TeachMe',
        contenu: 'Cet espace rassemble les informations importantes destinées à tous les élèves. Vous pouvez aimer et commenter cette annonce.',
        createdAt: nowIso,
        imageKey: 'COLLABORATION',
        quizResponses: [],
        likedByIds: [],
        comments: [],
      });
      addPublication(db, {
        id: 'demo-publication-lesson',
        authorId: admin.id,
        type: 'LECON',
        titre: 'Méthode : décomposer un problème',
        contenu: '1. Lire l’énoncé et repérer les informations utiles.\n2. Écrire la question avec ses propres mots.\n3. Choisir une opération et expliquer son choix.\n4. Vérifier que la réponse correspond bien à la question.',
        createdAt: nowIso,
        imageKey: 'ORIENTATION',
        videoId: 'sCouWwl0wBw',
        quizResponses: [],
        likedByIds: [],
        comments: [],
      });
      addPublication(db, {
        id: 'demo-publication-quiz',
        authorId: admin.id,
        type: 'QUIZ',
        titre: 'Quiz de démonstration · calcul mental',
        contenu: 'Combien font 7 × 8 ? Choisissez une réponse pour découvrir le résultat et les réponses du groupe.',
        createdAt: nowIso,
        imageKey: 'COLLABORATION',
        quizOptions: ['54', '56', '64', '48'],
        quizCorrectIndex: 1,
        quizResponses: [],
        likedByIds: [],
        comments: [],
      });
      addPublication(db, {
        id: 'demo-publication-contest',
        authorId: admin.id,
        type: 'CONCOURS',
        titre: 'Concours de démonstration · calcul mental',
        contenu: 'Première bonne réponse : gagnez le badge de lauréat du concours.',
        createdAt: nowIso,
        imageKey: 'ORIENTATION',
        quizOptions: ['36', '42', '48', '54'],
        quizCorrectIndex: 2,
        quizResponses: [],
        likedByIds: [],
        comments: [],
      });

      const eventTitles = [
        'Salon étudiant en ligne',
        'Découverte des métiers du numérique',
        'Rencontre avec des bénévoles',
        'Atelier d’orientation scolaire',
        'Journée métiers et formations',
        'Échange avec des étudiants',
        'Découvrir les métiers de la santé',
        'Atelier de préparation aux examens',
        'Rencontre autour des métiers de l’artisanat',
        'Forum des formations professionnelles',
        'Visite découverte d’un établissement',
        'Questions-réponses sur les études supérieures',
      ];
      for (const [index, titre] of eventTitles.entries()) {
        const publicationId = `demo-publication-event-${String(index + 1).padStart(2, '0')}`;
        const eventStartsAt = new Date(now.getTime() + (index + 3) * 24 * 60 * 60 * 1000);
        eventStartsAt.setHours(10, 0, 0, 0);
        addPublication(db, {
          id: publicationId,
          authorId: admin.id,
          type: 'EVENEMENT',
          titre,
          contenu: 'Un temps de découverte et d’échange pour poser vos questions, rencontrer des intervenants et explorer de nouvelles pistes d’orientation.',
          createdAt: nowIso,
          imageKey: index % 2 === 0 ? 'ORIENTATION' : 'COLLABORATION',
          eventStartsAt: eventStartsAt.toISOString(),
          eventFormat: index % 3 === 0 ? 'EN_LIGNE' : index % 3 === 1 ? 'PRESENTIEL' : 'HYBRIDE',
          eventLieu: index % 3 === 0 ? null : 'Lieu communiqué après inscription',
          quizResponses: [],
          likedByIds: [],
          comments: [],
        });
      }

      return {
        createdStudents,
        totalDemoStudents: demoStudents.length,
        demoStudentsWithLearningData: demoStudents.length,
        demoBulletins: db.bulletins.filter((bulletin) => bulletin.id.startsWith('demo-bulletin-')).length,
        demoBadges: db.profileBadges.filter((badge) => badge.id.startsWith('demo-badge-')).length,
        totalSessions: schoolClasses.filter((schoolClass) =>
          db.sessions.some((session) => session.id === `demo-session-${schoolClass.id}`),
        ).length + (db.sessions.some((session) => session.id === 'demo-live-now') ? 1 : 0),
        liveTestParticipants: liveTestParticipants.map((user) => user.identifiant),
        totalPublications: db.globalPublications.filter((publication) =>
          publication.id.startsWith('demo-publication-'),
        ).length,
      };
    });

    console.info(
      `Données de démonstration prêtes : ${result.createdStudents} élève(s) ajouté(s), ` +
        `${result.totalDemoStudents} comptes élèves au total, ${result.totalSessions} sessions, ` +
        `${result.totalPublications} publications, ${result.demoStudentsWithLearningData} profils scolaires démo, ` +
        `${result.demoBulletins} bulletins fictifs et ${result.demoBadges} badges fictifs.`,
    );
    console.info(
      `Salle Live immédiate : demo.admin + ${result.liveTestParticipants.join(', ')}.`,
    );
    console.info('Identifiants disponibles dans README.md (usage local uniquement).');
  } finally {
    await store.close();
  }
}

void seedDemoData().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Échec du seed de démonstration : ${message}`);
  process.exitCode = 1;
});
