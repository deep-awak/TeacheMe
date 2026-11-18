import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError, ServiceUnavailableError, ValidationError } from '../errors.js';
import type { Course, CourseAsset } from '@teachme/shared';
import { currentSchoolYear } from '@teachme/shared';
import {
  detectCourseMedia,
  MAX_PUBLIC_COURSE_MEDIA_BYTES,
  normalizedOriginalName,
} from '../storage/courseMedia.js';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class CourseService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount, publicMediaStorage } = this.runtime;
    return {
    async listPublicCourses(): Promise<Course[]> {
      const db = await store.read();
      return db.courses
        .filter((course) => course.isPublic === true)
        .map((course) => ({
          ...course,
          anneeScolaire: course.anneeScolaire ?? currentSchoolYear(new Date(course.createdAt)),
          typeRessource: course.typeRessource ?? 'LECON',
          auteurNom: 'Équipe TeachMe',
          classeNom: db.classes.find((schoolClass) => schoolClass.id === course.classeId)?.nom ?? 'Classe',
        }));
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
        anneeScolaire: c.anneeScolaire ?? currentSchoolYear(new Date(c.createdAt)),
        typeRessource: c.typeRessource ?? 'LECON',
        classeNom: db.classes.find((cls) => cls.id === c.classeId)?.nom ?? 'Classe',
      }));
    },

    async createCourse(
      actorId: string,
      input: {
        titre: string;
        matiere: string;
        classeId: string;
        description: string;
        anneeScolaire?: string;
        typeRessource?: Course['typeRessource'];
        chapitre?: string;
        isPublic: boolean;
        videoId?: string;
        videoCredit?: string;
        illustration?: Course['illustration'];
      },
    ): Promise<Course> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        if (input.isPublic && actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut publier un cours dans l’espace public.');
        }
        const cls = db.classes.find((c) => c.id === input.classeId);
        if (!cls) throw new ValidationError('Classe introuvable.');

        const course: Course = {
          id: `crs-${crypto.randomUUID().slice(0, 8)}`,
          titre: input.titre,
          matiere: input.matiere,
          classeId: cls.id,
          classeNom: cls.nom,
          anneeScolaire: input.anneeScolaire ?? currentSchoolYear(),
          typeRessource: input.typeRessource ?? 'LECON',
          chapitre: input.chapitre?.trim() || undefined,
          description: input.description,
          auteurNom: actor.nomComplet,
          createdAt: new Date().toISOString(),
          isPublic: input.isPublic,
          videoId: input.videoId,
          videoCredit: input.videoCredit,
          illustration: input.illustration,
        };
        db.courses.push(course);
        return course;
      });
    },

    async uploadPublicCourseAsset(
      actorId: string,
      courseId: string,
      file: { originalName: string; buffer: Buffer },
    ): Promise<Course> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);
      if (actor.role !== 'SUPERADMIN') {
        throw new ForbiddenError('Seul le superadmin peut publier un média de cours.');
      }
      const course = db.courses.find((candidate) => candidate.id === courseId);
      if (!course) throw new NotFoundError('Cours introuvable.');
      if (!course.isPublic) {
        throw new ForbiddenError('Les médias GitHub sont réservés aux cours publics.');
      }
      if (!publicMediaStorage) {
        throw new ServiceUnavailableError('Le stockage GitHub des médias publics n’est pas configuré.');
      }
      if (file.buffer.byteLength > MAX_PUBLIC_COURSE_MEDIA_BYTES) {
        throw new ValidationError('Un média de cours public ne peut pas dépasser 50 Mo.');
      }

      const detected = detectCourseMedia(file.buffer);
      if (!detected) {
        throw new ValidationError('Formats acceptés : image PNG/JPEG/WebP, vidéo MP4/WebM ou PDF.');
      }
      const stored = await publicMediaStorage.put(
        file.buffer,
        detected.folder,
        detected.extension,
      );
      const asset: CourseAsset = {
        id: `asset-${crypto.randomUUID()}`,
        fileName: normalizedOriginalName(file.originalName),
        mimeType: detected.mimeType,
        sizeBytes: file.buffer.byteLength,
        url: stored.url,
        path: stored.path,
        uploadedAt: new Date().toISOString(),
      };

      return store.update((next) => {
        const target = next.courses.find((candidate) => candidate.id === courseId);
        if (!target || !target.isPublic) {
          throw new NotFoundError('Le cours public n’existe plus.');
        }
        target.assets ??= [];
        target.assets.push(asset);
        return target;
      });
    },
    };
  }
}
