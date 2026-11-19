import dotenv from 'dotenv';
import { loadConfig } from '../src/lib/config.js';
import { createAesGcmEncryption, createPasswordHasher } from '../src/lib/security/crypto.js';
import { createPrismaDataStore } from '../src/models/prismaStore.js';

dotenv.config({ quiet: true });

const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? 'TeachMe_Admin!2026';
const DEMO_STUDENT_PASSWORD = process.env.DEMO_STUDENT_PASSWORD ?? 'TeachMe_Eleve!2026';

import { seedDemoUsers } from './seedDemoUsers.js';
import { seedDemoLiveSession } from './seedDemoLiveSession.js';
import { seedDemoLearningData } from './seedDemoLearningData.js';
import { seedDemoContent } from './seedDemoContent.js';
import { seedDemoElections } from './seedDemoElections.js';
import { seedDemoCurriculum } from './seedDemoCurriculum.js';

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
      const { admin, schoolClasses, createdStudents } = seedDemoUsers(db, now, nowIso, adminPasswordHash, studentPasswordHash);
      const liveTestParticipants = seedDemoLiveSession(db, admin, schoolClasses, now, nowIso);
      seedDemoElections(db, now);
      const curriculumResources = seedDemoCurriculum(db, admin, now);
      seedDemoLearningData(db, now, encryption);
      seedDemoContent(db, admin, schoolClasses, now, nowIso);
      const demoStudents = db.users.filter((user) => user.identifiant.startsWith('demo.') && user.role !== 'SUPERADMIN');
      return {
        createdStudents,
        totalDemoStudents: demoStudents.length,
        demoStudentsWithLearningData: demoStudents.length,
        demoBulletins: db.bulletins.filter((bulletin) => bulletin.id.startsWith('demo-bulletin-')).length,
        demoBadges: db.profileBadges.filter((badge) => badge.id.startsWith('demo-badge-')).length,
        totalSessions: schoolClasses.filter((schoolClass) =>
          db.sessions.some((session) => session.id === `demo-session-${schoolClass.id}`),
        ).length + (db.sessions.some((session) => session.id === 'demo-live-now') ? 1 : 0),
        liveTestParticipants,
        totalPublications: db.globalPublications.filter((publication) =>
          publication.id.startsWith('demo-publication-'),
        ).length,
        completedClassElections: db.classes.filter((schoolClass) =>
          db.classGroups.some((group) =>
            group.classeId === schoolClass.id && group.delegateId &&
            db.delegateElections.some((election) =>
              election.id === group.electionId && election.status === 'CLOTUREE' && election.winnerId === group.delegateId,
            ),
          ),
        ).length,
        curriculumResources,
      };
    });
    console.info(
      `Données de démonstration prêtes : ${result.createdStudents} élève(s) ajouté(s), ` +
        `${result.totalDemoStudents} comptes élèves au total, ${result.totalSessions} sessions, ` +
        `${result.totalPublications} publications, ${result.demoStudentsWithLearningData} profils scolaires démo, ` +
        `${result.demoBulletins} bulletins fictifs, ${result.demoBadges} badges fictifs et ` +
        `${result.completedClassElections} élections de classe clôturées avec résultat, ` +
        `${result.curriculumResources} ressources de programme ajoutées.`,
    );
    console.info(`Salle Live immédiate : demo.admin + ${result.liveTestParticipants.join(', ')}.`);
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
