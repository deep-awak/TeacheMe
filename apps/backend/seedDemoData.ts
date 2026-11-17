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
const DEMO_ADMIN_PASSWORD = 'TeachMe_Admin!2026';
const DEMO_STUDENT_PASSWORD = 'TeachMe_Eleve!2026';
const STUDENT_COUNT = 1000;

function assertLocalDatabase(databaseUrl: string, nodeEnv: string): void {
  const { hostname, protocol } = new URL(databaseUrl);
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
  if (
    nodeEnv === 'production' ||
    !['postgres:', 'postgresql:'].includes(protocol) ||
    !localHosts.has(hostname)
  ) {
    throw new Error('Le seed de démonstration est limité à PostgreSQL sur localhost en développement ou test.');
  }
}

function addPublication(
  db: TeachMeDatabase,
  publication: TeachMeDatabase['globalPublications'][number],
): void {
  if (!db.globalPublications.some((existing) => existing.id === publication.id)) {
    db.globalPublications.push(publication);
  }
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
      const existingUsernames = new Set(
        db.users.map((user) => user.identifiant.toLocaleLowerCase('fr')),
      );
      let createdStudents = 0;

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

      const demoGradePeriods = [
        { period: 'Trimestre 1 · Démo', scores: [10, 12, 13, 11] },
        { period: 'Trimestre 2 · Démo', scores: [12, 13, 14, 12] },
        { period: 'Trimestre 3 · Démo', scores: [14, 15, 13, 16] },
      ];
      const demoSubjects = ['Mathématiques', 'Français', 'Sciences', 'Histoire'];
      for (const [studentIndex, participant] of liveTestParticipants.entries()) {
        for (const [periodIndex, gradePeriod] of demoGradePeriods.entries()) {
          const bulletinId = `demo-bulletin-${participant.id}-${periodIndex + 1}`;
          if (db.bulletins.some((bulletin) => bulletin.id === bulletinId)) continue;
          const scores = gradePeriod.scores.map((score) => Math.min(20, score + (studentIndex % 2)));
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
            etudiantId: participant.id,
            periode: gradePeriod.period,
            encryptedPayload: encrypted.payload,
            fingerprint: encrypted.fingerprint,
            attachmentStorageKey: null,
            attachmentName: null,
            profileSummaryConsent: true,
            createdAt: new Date(now.getTime() - (demoGradePeriods.length - periodIndex) * 30 * 24 * 60 * 60 * 1000).toISOString(),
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
        totalDemoStudents: db.users.filter((user) => user.identifiant.startsWith('demo.etudiant')).length,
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
        `${result.totalPublications} publications.`,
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
