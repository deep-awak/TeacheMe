import { assignStudentToClassGroup, ensureDefaultLibraryFolders, ensureDefaultSchoolClasses } from '../src/models/jsonStore.js';
import type { StoredUser, TeachMeDatabase } from '../src/types/database.js';

const DEMO_ADMIN_USERNAME = 'demo.admin';
const STUDENT_COUNT = 1000;

export function seedDemoUsers(db: TeachMeDatabase, now: Date, nowIso: string, adminPasswordHash: string, studentPasswordHash: string) {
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
  return { admin, schoolClasses, createdStudents };
}
