import crypto from 'node:crypto';
import type { EncryptionService, PasswordHasher } from '../security/crypto.js';
import type { FileStorage } from '../storage/fileStorage.js';
import { detectAllowedMimeAndExt } from '../storage/fileStorage.js';
import type { DataStore, StoredBulletin, StoredResource, StoredSession, StoredUser, TeachMeDatabase } from '../store/jsonStore.js';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../errors.js';
import type {
  AccountStatus,
  BulletinAuditEntry,
  BulletinSummary,
  Course,
  CreateFeedbackInput,
  CreateSessionInput,
  DecryptedBulletin,
  DepositBulletinInput,
  LibraryResource,
  LoginInput,
  PublicUser,
  RegisterInput,
  SchoolClass,
  SessionFeedback,
  StudySession,
  UpdateProfileInput,
} from '../../src/shared/schemas.js';

export type TeachMeServiceDeps = {
  store: DataStore;
  hasher: PasswordHasher;
  encryption: EncryptionService;
  fileStorage: FileStorage;
  randomSource?: () => number;
};

function toPublicUser(user: StoredUser, classes: SchoolClass[]): PublicUser {
  const cls = user.classeId ? classes.find((c) => c.id === user.classeId) : undefined;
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
    createdAt: user.createdAt,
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

  const findUserOrThrow = (db: TeachMeDatabase, userId: string): StoredUser => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new UnauthorizedError('Session invalide ou utilisateur introuvable.');
    return user;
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

    async register(input: RegisterInput): Promise<PublicUser> {
      const passwordHash = await hasher.hash(input.password);
      return store.update((db) => {
        const exists = db.users.some(
          (u) => u.identifiant.toLowerCase() === input.identifiant.toLowerCase(),
        );
        if (exists) {
          throw new ConflictError('Cet identifiant est déjà utilisé par un autre étudiant.');
        }

        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls) {
          throw new ValidationError('La classe sélectionnée n’existe pas.');
        }

        const statut: AccountStatus = input.role === 'ETUDIANT_BENEFICIAIRE' ? 'EN_ATTENTE' : 'VALIDE';

        const newUser: StoredUser = {
          id: `usr-${crypto.randomUUID().slice(0, 8)}`,
          identifiant: input.identifiant.toLowerCase(),
          emailFoyer: input.emailFoyer.toLowerCase(),
          nomComplet: input.nomComplet,
          passwordHash,
          role: input.role,
          statut,
          classeId: cls.id,
          bio: '',
          createdAt: new Date().toISOString(),
        };

        db.users.push(newUser);
        return toPublicUser(newUser, db.classes);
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
      return toPublicUser(user, db.classes);
    },

    async loginDemoByIdentifiant(identifiant: string): Promise<PublicUser> {
      const db = await store.read();
      const user = db.users.find((u) => u.identifiant === identifiant);
      if (!user) {
        throw new NotFoundError('Compte de démonstration introuvable.');
      }
      return toPublicUser(user, db.classes);
    },

    async updateProfile(userId: string, input: UpdateProfileInput): Promise<PublicUser> {
      return store.update((db) => {
        const user = findUserOrThrow(db, userId);
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls && user.role !== 'SUPERADMIN') {
          throw new ValidationError('Classe introuvable.');
        }
        user.nomComplet = input.nomComplet;
        if (cls) user.classeId = cls.id;
        if (typeof input.bio === 'string') user.bio = input.bio;
        return toPublicUser(user, db.classes);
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
        return toPublicUser(target, db.classes);
      });
    },

    async createClass(actorId: string, nom: string, niveau: string): Promise<SchoolClass> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut créer une classe.');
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
      input: { titre: string; matiere: string; classeId: string; description: string },
    ): Promise<Course> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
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
        };
        db.courses.push(course);
        return course;
      });
    },

    async listResources(actorId: string): Promise<{ owned: LibraryResource[]; sharedWithMe: LibraryResource[] }> {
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
          courseId: r.courseId,
          createdAt: r.createdAt,
        };
      };

      return {
        owned: db.resources.filter((r) => r.ownerId === actor.id).map(mapResource),
        sharedWithMe: db.resources
          .filter((r) => r.ownerId !== actor.id && r.sharedWithIds.includes(actor.id))
          .map(mapResource),
      };
    },

    async uploadResource(
      actorId: string,
      payload: { titre: string; matiere: string; courseId: string | null; originalName: string; mimeType: string; buffer: Buffer },
    ): Promise<LibraryResource> {
      const dbRead = await store.read();
      const actorCheck = findUserOrThrow(dbRead, actorId);
      assertValidatedAccount(actorCheck);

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
          courseId: payload.courseId,
          storageKey,
          createdAt: new Date().toISOString(),
        };
        db.resources.unshift(res);
        return {
          ...res,
          ownerNom: actor.nomComplet,
          sharedWithIdentifiants: [],
        };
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

    async listSessions(actorId: string): Promise<StudySession[]> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      return db.sessions.map((s) => {
        const anim = db.users.find((u) => u.id === s.animateurId);
        const cls = db.classes.find((c) => c.id === s.classeId);
        const fbs = db.feedbacks.filter((f) => f.sessionId === s.id);
        const avg = fbs.length > 0 ? Number((fbs.reduce((acc, f) => acc + f.note, 0) / fbs.length).toFixed(1)) : null;

        return {
          ...s,
          animateurNom: anim?.nomComplet ?? 'Animateur',
          animateurIdentifiant: anim?.identifiant ?? 'animateur',
          classeNom: cls?.nom ?? 'Classe',
          inscritsDetails: s.inscritsIds.map((uid) => {
            const u = db.users.find((usr) => usr.id === uid);
            return {
              id: uid,
              nomComplet: u?.nomComplet ?? 'Étudiant',
              identifiant: u?.identifiant ?? 'etudiant',
              selectionne: s.selectionnesIds.includes(uid),
            };
          }),
          feedbackCount: fbs.length,
          averageRating: avg,
        };
      });
    },

    async createSession(actorId: string, input: CreateSessionInput): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);

        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls) throw new ValidationError('Classe introuvable.');

        const session: StoredSession = {
          id: `ses-${crypto.randomUUID().slice(0, 8)}`,
          animateurId: actor.id,
          classeId: cls.id,
          matiere: input.matiere,
          theme: input.theme,
          dateHeure: input.dateHeure,
          dureeMinutes: input.dureeMinutes,
          nbPlaces: input.nbPlaces,
          statut: 'OUVERTE',
          inscritsIds: [],
          selectionnesIds: [],
          createdAt: new Date().toISOString(),
        };
        db.sessions.unshift(session);

        return {
          ...session,
          animateurNom: actor.nomComplet,
          animateurIdentifiant: actor.identifiant,
          classeNom: cls.nom,
          inscritsDetails: [],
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
        if (ses.animateurId === actor.id) {
          throw new ValidationError('Vous êtes déjà l’animateur de cette session.');
        }
        if (ses.statut !== 'OUVERTE') {
          throw new ValidationError('Les inscriptions sont closes pour cette session.');
        }
        if (!ses.inscritsIds.includes(actor.id)) {
          ses.inscritsIds.push(actor.id);
        }

        const anim = db.users.find((u) => u.id === ses.animateurId);
        const cls = db.classes.find((c) => c.id === ses.classeId);
        return {
          ...ses,
          animateurNom: anim?.nomComplet ?? 'Animateur',
          animateurIdentifiant: anim?.identifiant ?? 'animateur',
          classeNom: cls?.nom ?? 'Classe',
        };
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
        if (ses.inscritsIds.length === 0) {
          throw new ValidationError('Aucun étudiant inscrit pour effectuer le tirage au sort.');
        }

        // Fisher-Yates shuffle using injected RNG
        const pool = [...ses.inscritsIds];
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(rng() * (i + 1));
          const tmp = pool[i];
          const swapVal = pool[j];
          if (tmp !== undefined && swapVal !== undefined) {
            pool[i] = swapVal;
            pool[j] = tmp;
          }
        }

        ses.selectionnesIds = pool.slice(0, ses.nbPlaces);
        ses.statut = 'TIRAGE_EFFECTUE';

        const anim = db.users.find((u) => u.id === ses.animateurId);
        const cls = db.classes.find((c) => c.id === ses.classeId);
        return {
          ...ses,
          animateurNom: anim?.nomComplet ?? 'Animateur',
          animateurIdentifiant: anim?.identifiant ?? 'animateur',
          classeNom: cls?.nom ?? 'Classe',
          inscritsDetails: ses.inscritsIds.map((uid) => {
            const u = db.users.find((usr) => usr.id === uid);
            return {
              id: uid,
              nomComplet: u?.nomComplet ?? 'Étudiant',
              identifiant: u?.identifiant ?? 'etudiant',
              selectionne: ses.selectionnesIds.includes(uid),
            };
          }),
        };
      });
    },

    async updateSessionStatus(
      actorId: string,
      sessionId: string,
      statut: 'EN_COURS' | 'TERMINEE' | 'ANNULEE',
    ): Promise<StudySession> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        const ses = db.sessions.find((s) => s.id === sessionId);
        if (!ses) throw new NotFoundError('Session introuvable.');
        if (ses.animateurId !== actor.id && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul l’animateur peut changer le statut de cette session.');
        }
        ses.statut = statut;
        const anim = db.users.find((u) => u.id === ses.animateurId);
        const cls = db.classes.find((c) => c.id === ses.classeId);
        return {
          ...ses,
          animateurNom: anim?.nomComplet ?? 'Animateur',
          animateurIdentifiant: anim?.identifiant ?? 'animateur',
          classeNom: cls?.nom ?? 'Classe',
        };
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
