import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import type {
  AccountStatus,
  BulletinAuditEntry,
  Course,
  LibraryResource,
  SchoolClass,
  SessionFeedback,
  SessionStatus,
  UserRole,
} from '../../src/shared/schemas.js';

export type StoredUser = {
  id: string;
  identifiant: string;
  emailFoyer: string;
  nomComplet: string;
  passwordHash: string;
  role: UserRole;
  statut: AccountStatus;
  classeId: string | null;
  bio: string;
  createdAt: string;
};

export type StoredResource = Omit<LibraryResource, 'ownerNom' | 'sharedWithIdentifiants'> & {
  storageKey: string;
};

export type StoredSession = {
  id: string;
  animateurId: string;
  classeId: string;
  matiere: string;
  theme: string;
  dateHeure: string;
  dureeMinutes: number;
  nbPlaces: number;
  statut: SessionStatus;
  inscritsIds: string[];
  selectionnesIds: string[];
  createdAt: string;
};

export type StoredBulletin = {
  id: string;
  etudiantId: string;
  periode: string;
  encryptedPayload: string;
  fingerprint: string;
  attachmentStorageKey: string | null;
  attachmentName: string | null;
  createdAt: string;
};

export type TeachMeDatabase = {
  users: StoredUser[];
  classes: SchoolClass[];
  courses: Course[];
  resources: StoredResource[];
  sessions: StoredSession[];
  feedbacks: SessionFeedback[];
  bulletins: StoredBulletin[];
  bulletinAudits: BulletinAuditEntry[];
};

export type DataStore = {
  read: () => Promise<TeachMeDatabase>;
  update: <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T) => Promise<T>;
};

export async function createJsonDataStore(deps: {
  filePath: string;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
}): Promise<DataStore> {
  const { filePath, hasher, encryption, fileStorage } = deps;

  let writeQueue: Promise<unknown> = Promise.resolve();

  const buildInitialSeed = async (): Promise<TeachMeDatabase> => {
    const now = new Date();
    const isoNow = now.toISOString();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
    const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16);
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

    const demoHash = await hasher.hash('soleil2026');

    const cls3e: SchoolClass = { id: 'cls-3e-a', nom: 'Troisième A', niveau: 'Collège (Brevet)', createdAt: isoNow };
    const cls2nde: SchoolClass = { id: 'cls-2nde-c', nom: 'Seconde C', niveau: 'Lycée', createdAt: isoNow };
    const cls1ere: SchoolClass = { id: 'cls-1ere-s', nom: 'Première S', niveau: 'Lycée Scientifique', createdAt: isoNow };
    const clsTermS: SchoolClass = { id: 'cls-term-s', nom: 'Terminale S', niveau: 'Baccalauréat S', createdAt: isoNow };
    const clsTermL: SchoolClass = { id: 'cls-term-l', nom: 'Terminale L', niveau: 'Baccalauréat L', createdAt: isoNow };

    const adminId = 'usr-superadmin';
    const tokyId = 'usr-toky';
    const mioraId = 'usr-miora';
    const heryId = 'usr-hery';
    const nomenaId = 'usr-nomena';
    const fanjaId = 'usr-fanja';

    const users: StoredUser[] = [
      {
        id: adminId,
        identifiant: 'superadmin',
        emailFoyer: 'vie.etudiante@enfantsdusoleil.mg',
        nomComplet: 'Claire Randria (Responsable ONG)',
        passwordHash: demoHash,
        role: 'SUPERADMIN',
        statut: 'VALIDE',
        classeId: null,
        bio: 'Responsable de la vie étudiante — Les Enfants du Soleil Madagascar.',
        createdAt: isoNow,
      },
      {
        id: tokyId,
        identifiant: 'toky.rakoto',
        emailFoyer: 'foyer.rakoto@enfantsdusoleil.mg',
        nomComplet: 'Toky Rakotomalala',
        passwordHash: demoHash,
        role: 'ETUDIANT_BENEFICIAIRE',
        statut: 'VALIDE',
        classeId: clsTermS.id,
        bio: 'Foyer d’Ambatolampy · Passionné de mathématiques et physique, animateur d’entraide.',
        createdAt: isoNow,
      },
      {
        id: mioraId,
        identifiant: 'miora.rakoto',
        emailFoyer: 'foyer.rakoto@enfantsdusoleil.mg',
        nomComplet: 'Miora Rakotomalala',
        passwordHash: demoHash,
        role: 'ETUDIANT_BENEFICIAIRE',
        statut: 'VALIDE',
        classeId: cls1ere.id,
        bio: 'Foyer d’Ambatolampy · Préparation aux épreuves de français et sciences.',
        createdAt: isoNow,
      },
      {
        id: heryId,
        identifiant: 'hery.rasoa',
        emailFoyer: 'foyer.rasoa@enfantsdusoleil.mg',
        nomComplet: 'Hery Rasoanaivo',
        passwordHash: demoHash,
        role: 'ETUDIANT_BENEFICIAIRE',
        statut: 'EN_ATTENTE',
        classeId: cls3e.id,
        bio: 'Foyer d’Antsirabe · Compte en attente de validation par la responsable ONG.',
        createdAt: isoNow,
      },
      {
        id: nomenaId,
        identifiant: 'nomena.andria',
        emailFoyer: 'nomena.andria@gmail.com',
        nomComplet: 'Nomena Andriamanantena',
        passwordHash: demoHash,
        role: 'ETUDIANT_EXTERNE',
        statut: 'VALIDE',
        classeId: clsTermS.id,
        bio: 'Étudiant externe partenaire d’Antananarivo · Entraide en chimie et algèbre.',
        createdAt: isoNow,
      },
      {
        id: fanjaId,
        identifiant: 'fanja.ravelo',
        emailFoyer: 'foyer.rakoto@enfantsdusoleil.mg',
        nomComplet: 'Fanja Ravelomanana',
        passwordHash: demoHash,
        role: 'ETUDIANT_BENEFICIAIRE',
        statut: 'VALIDE',
        classeId: clsTermS.id,
        bio: 'Foyer d’Ambatolampy · Préparation Bac Terminale S.',
        createdAt: isoNow,
      },
    ];

    const courses: Course[] = [
      {
        id: 'crs-maths-ts',
        titre: 'Nombres complexes et géométrie',
        matiere: 'Mathématiques',
        classeId: clsTermS.id,
        description: 'Forme algébrique, module, argument et applications aux transformations du plan pour le Baccalauréat S.',
        auteurNom: 'Toky Rakotomalala',
        createdAt: isoNow,
      },
      {
        id: 'crs-phys-ts',
        titre: 'Mécanique newtonienne et lois de Kepler',
        matiere: 'Physique-Chimie',
        classeId: clsTermS.id,
        description: 'Bilans des forces, mouvement dans un champ uniforme et exercices types corrigés.',
        auteurNom: 'Nomena Andriamanantena',
        createdAt: isoNow,
      },
      {
        id: 'crs-fr-1s',
        titre: 'Méthodologie du commentaire composé',
        matiere: 'Français',
        classeId: cls1ere.id,
        description: 'Construire une problématique claire, relever les procédés stylistiques et rédiger une introduction structurée.',
        auteurNom: 'Miora Rakotomalala',
        createdAt: isoNow,
      },
      {
        id: 'crs-svt-3e',
        titre: 'Génétique et transmission des caractères',
        matiere: 'SVT',
        classeId: cls3e.id,
        description: 'Chromosomes, caryotypes et exercices guidés pour le Brevet des Collèges.',
        auteurNom: 'Claire Randria',
        createdAt: isoNow,
      },
    ];

    // Write real downloadable files into local FileStorage for seeded library resources
    const mathNoteBuf = Buffer.from(
      `FICHE DE REVISION — NOMBRES COMPLEXES (TERMINALE S)\nLes Enfants du Soleil Madagascar · TeachMe\n\n1. Forme algébrique : z = a + ib avec a, b réels et i^2 = -1.\n2. Module : |z| = sqrt(a^2 + b^2).\n3. Forme trigonométrique : z = r (cos θ + i sin θ).\n4. Exercice : Calculer le module et un argument de z = 1 + i*sqrt(3).\nRéponse : |z| = 2, θ = π/3 [2π].\n`,
      'utf8',
    );
    const mathKey = await fileStorage.put(mathNoteBuf, '.txt');

    const physNoteBuf = Buffer.from(
      `EXERCICES CORRIGES — LOIS DE NEWTON (TERMINALE S)\nLes Enfants du Soleil Madagascar · TeachMe\n\nProblème 1 : Chute libre sans vitesse initiale...\nCorrigé détaillé étape par étape pour révision en binôme.\n`,
      'utf8',
    );
    const physKey = await fileStorage.put(physNoteBuf, '.txt');

    const frNoteBuf = Buffer.from(
      `PLAN DETAILLE — COMMENTAIRE COMPOSE (PREMIERE S)\nLes Enfants du Soleil Madagascar · TeachMe\n\nIntroduction : Amorcer, présenter l'auteur et le texte, problématique, annonce du plan.\n`,
      'utf8',
    );
    const frKey = await fileStorage.put(frNoteBuf, '.txt');

    const resources: StoredResource[] = [
      {
        id: 'res-complexes',
        titre: 'Fiche synthèse : Nombres complexes & exercices',
        matiere: 'Mathématiques',
        type: 'NOTE',
        fileName: 'fiche-nombres-complexes-ts.txt',
        mimeType: 'text/plain; charset=utf-8',
        sizeBytes: mathNoteBuf.byteLength,
        ownerId: tokyId,
        sharedWithIds: [mioraId, nomenaId],
        courseId: 'crs-maths-ts',
        storageKey: mathKey,
        createdAt: isoNow,
      },
      {
        id: 'res-newton',
        titre: 'Série d’exercices corrigés : Lois de Newton',
        matiere: 'Physique-Chimie',
        type: 'NOTE',
        fileName: 'exercices-newton-corriges.txt',
        mimeType: 'text/plain; charset=utf-8',
        sizeBytes: physNoteBuf.byteLength,
        ownerId: nomenaId,
        sharedWithIds: [tokyId],
        courseId: 'crs-phys-ts',
        storageKey: physKey,
        createdAt: isoNow,
      },
      {
        id: 'res-commentaire',
        titre: 'Guide privé : Commentaire composé (1ère S)',
        matiere: 'Français',
        type: 'NOTE',
        fileName: 'guide-commentaire-compose.txt',
        mimeType: 'text/plain; charset=utf-8',
        sizeBytes: frNoteBuf.byteLength,
        ownerId: mioraId,
        sharedWithIds: [],
        courseId: 'crs-fr-1s',
        storageKey: frKey,
        createdAt: isoNow,
      },
    ];

    const sessions: StoredSession[] = [
      {
        id: 'ses-live-maths',
        animateurId: tokyId,
        classeId: clsTermS.id,
        matiere: 'Mathématiques',
        theme: 'Résolution d’annales : Nombres complexes et suites',
        dateHeure: inTwoHours,
        dureeMinutes: 60,
        nbPlaces: 6,
        statut: 'EN_COURS',
        inscritsIds: [mioraId, nomenaId, fanjaId],
        selectionnesIds: [mioraId, nomenaId, fanjaId],
        createdAt: isoNow,
      },
      {
        id: 'ses-ouverte-phys',
        animateurId: nomenaId,
        classeId: clsTermS.id,
        matiere: 'Physique-Chimie',
        theme: 'Cinématique et bilan des forces — Entraînement Bac',
        dateHeure: tomorrow,
        dureeMinutes: 75,
        nbPlaces: 5,
        statut: 'OUVERTE',
        inscritsIds: [tokyId, mioraId, fanjaId],
        selectionnesIds: [],
        createdAt: isoNow,
      },
      {
        id: 'ses-terminee-fr',
        animateurId: mioraId,
        classeId: cls1ere.id,
        matiere: 'Français',
        theme: 'Atelier méthodologique : Problématiser un texte littéraire',
        dateHeure: yesterday,
        dureeMinutes: 50,
        nbPlaces: 5,
        statut: 'TERMINEE',
        inscritsIds: [tokyId, fanjaId],
        selectionnesIds: [tokyId, fanjaId],
        createdAt: isoNow,
      },
    ];

    const feedbacks: SessionFeedback[] = [
      {
        id: 'fb-1',
        sessionId: 'ses-terminee-fr',
        auteurId: fanjaId,
        auteurNom: 'Fanja Ravelomanana',
        animateurId: mioraId,
        note: 5,
        commentaire: 'Explications très claires sur l’annonce du plan, merci beaucoup Miora !',
        createdAt: isoNow,
      },
    ];

    const bulletinContent = JSON.stringify({
      etablissement: 'Lycée Mixte d’Ambatolampy',
      moyenneGenerale: 15.4,
      redoublement: false,
      matieresNotes: 'Mathématiques : 17/20\nPhysique-Chimie : 15.5/20\nSVT : 14.5/20\nFrançais : 14/20\nAnglais : 16/20',
      appreciation: 'Élève sérieux et solidaire, excellente progression scientifique ce trimestre.',
    });
    const encryptedBulletin = encryption.encrypt(bulletinContent);

    const bulletins: StoredBulletin[] = [
      {
        id: 'bul-toky-t1',
        etudiantId: tokyId,
        periode: 'Trimestre 1 — 2026',
        encryptedPayload: encryptedBulletin.payload,
        fingerprint: encryptedBulletin.fingerprint,
        attachmentStorageKey: null,
        attachmentName: null,
        createdAt: isoNow,
      },
    ];

    const bulletinAudits: BulletinAuditEntry[] = [];

    return {
      users,
      classes: [cls3e, cls2nde, cls1ere, clsTermS, clsTermL],
      courses,
      resources,
      sessions,
      feedbacks,
      bulletins,
      bulletinAudits,
    };
  };

  const ensureInitialized = async (): Promise<TeachMeDatabase> => {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      return JSON.parse(raw) as TeachMeDatabase;
    } catch {
      const seeded = await buildInitialSeed();
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, JSON.stringify(seeded, null, 2), 'utf8');
      return seeded;
    }
  };

  // Initialize once on boot
  await ensureInitialized();

  const read = async (): Promise<TeachMeDatabase> => {
    await writeQueue;
    return ensureInitialized();
  };

  const update = async <T>(mutator: (db: TeachMeDatabase) => Promise<T> | T): Promise<T> => {
    const task = writeQueue.then(async () => {
      const db = await ensureInitialized();
      const result = await mutator(db);
      const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(db, null, 2), 'utf8');
      await fs.rename(tmpPath, filePath);
      return result;
    });
    writeQueue = task.catch(() => undefined);
    return task;
  };

  return { read, update };
}
