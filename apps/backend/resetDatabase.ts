import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { compose } from './src/compose.ts';
import { createPasswordHasher } from './src/lib/security/crypto.ts';

dotenv.config();

const superadminIdentifiant = process.env.SUPERADMIN_IDENTIFIANT ?? 'superadmin';
const superadminPassword = process.env.SUPERADMIN_PASSWORD ?? 'TeachMe_Admin_2026!Secure';
const studentPassword = process.env.STUDENT_PASSWORD ?? 'Eleve_2026!Secure';

const app = await compose(process.env);
const hasher = createPasswordHasher();
const superadminPasswordHash = await hasher.hash(superadminPassword);
const studentPasswordHash = await hasher.hash(studentPassword);

await app.store.update((db) => {
    db.users = [];
    db.classes = [];
    db.courses = [];
    db.resources = [];
    db.libraryFolders = [];
    db.sessions = [];
    db.feedbacks = [];
    db.bulletins = [];
    db.bulletinAudits = [];
    db.eventProposals = [];
    db.classGroups = [];
    db.communityPosts = [];
    db.globalPublications = [];
    db.delegateElections = [];
    db.profileBadges = [];
    db.assessments = [];

    const now = new Date().toISOString();
    db.users.push({
        id: 'usr-superadmin',
        identifiant: superadminIdentifiant,
        emailFoyer: process.env.SUPERADMIN_EMAIL ?? 'superadmin@teachme.local',
        nomComplet: process.env.SUPERADMIN_NAME ?? 'Superadministrateur TeachMe',
        passwordHash: superadminPasswordHash,
        role: 'SUPERADMIN',
        statut: 'VALIDE',
        classeId: null,
        bio: '',
        createdAt: now,
        emailVerifiedAt: now,
        requiresPasswordSetup: false,
        requiresEmailVerification: false,
    });

    const classDefinitions = [
        ['cls-primaire-cp', 'CP', 'Primaire'], ['cls-primaire-ce1', 'CE1', 'Primaire'],
        ['cls-primaire-ce2', 'CE2', 'Primaire'], ['cls-primaire-cm1', 'CM1', 'Primaire'],
        ['cls-primaire-cm2', 'CM2', 'Primaire'], ['cls-college-6e', '6e', 'Collège'],
        ['cls-college-5e', '5e', 'Collège'], ['cls-college-4e', '4e', 'Collège'],
        ['cls-college-3e', '3e', 'Collège'], ['cls-lycee-seconde', 'Seconde', 'Lycée'],
        ['cls-lycee-premiere', 'Première', 'Lycée'], ['cls-lycee-terminale', 'Terminale', 'Lycée'],
    ] as const;

    for (const [classId, className, level] of classDefinitions) {
        db.classes.push({ id: classId, nom: className, niveau: level, createdAt: now });
        for (let index = 1; index <= 10; index += 1) {
            const slug = className.toLocaleLowerCase('fr').replace(/[^a-z0-9]+/g, '-');
            const identifiant = `eleve.${slug}.${String(index).padStart(2, '0')}`;
            db.users.push({
                id: `usr-${crypto.randomUUID()}`,
                identifiant,
                emailFoyer: `${identifiant}@teachme.local`,
                nomComplet: `Élève ${className} ${String(index).padStart(2, '0')}`,
                passwordHash: studentPasswordHash,
                role: 'ETUDIANT_BENEFICIAIRE',
                statut: 'VALIDE',
                classeId: classId,
                bio: '',
                createdAt: now,
                emailVerifiedAt: now,
                requiresPasswordSetup: false,
                requiresEmailVerification: false,
            });
        }
    }
});

const keepIds = (await app.store.read()).users.map((user) => user.id);
await app.store.close();

if (process.env.DATABASE_URL) {
    const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });
    await prisma.user.deleteMany({
        where: { appId: { notIn: keepIds } },
    });
    await prisma.$disconnect();
}

console.log(`Base nettoyée. Superadmin: ${superadminIdentifiant}`);
console.log(`10 utilisateurs créés dans chacune des 12 classes.`);
