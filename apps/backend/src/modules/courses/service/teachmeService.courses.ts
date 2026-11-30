import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError, ServiceUnavailableError, ValidationError } from '@/lib/errors.js';
import type { Course, CourseAsset, CourseListQuery, CoursePage } from '@teachme/shared';
import { currentSchoolYear } from '@teachme/shared';
import type { CreateCourseInput, PublicCourseAssetUpload } from '@/types/courses.js';
import {
  detectCourseMedia,
  MAX_PUBLIC_COURSE_MEDIA_BYTES,
  normalizedOriginalName,
} from '@/lib/storage/courseMedia.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { paginateByCreatedAt } from '@/utils/cursorPagination.js';

export class CourseService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount, publicMediaStorage } = this.runtime;
    return {
    async listPublicCourses(query: CourseListQuery = {}): Promise<CoursePage> {
      const db = await store.read();
      const search = query.search?.trim().toLocaleLowerCase('fr');
      const baseCourses = db.courses
        .filter((course) => course.isPublic === true)
        .map((course) => ({
          ...course,
          anneeScolaire: course.anneeScolaire ?? currentSchoolYear(new Date(course.createdAt)),
          typeRessource: course.typeRessource ?? 'LECON',
          auteurNom: 'Équipe TeachMe',
          classeNom: db.classes.find((schoolClass) => schoolClass.id === course.classeId)?.nom ?? 'Classe',
        }));
      const schoolYears = [...new Set(baseCourses.map((course) => course.anneeScolaire))].sort().reverse();
      const subjects = [...new Set(baseCourses.map((course) => course.matiere))].sort((left, right) => left.localeCompare(right, 'fr'));
      const courses = baseCourses.filter((course) =>
          (!query.courseId || course.id === query.courseId)
          &&
          (!query.classeId || course.classeId === query.classeId)
          && (!query.anneeScolaire || course.anneeScolaire === query.anneeScolaire)
          && (!query.matiere || course.matiere === query.matiere)
          && (!query.typeRessource || course.typeRessource === query.typeRessource)
          && (!search || [course.titre, course.description, course.matiere, course.classeNom]
            .some((value) => value.toLocaleLowerCase('fr').includes(search))),
        );
      return { ...paginateByCreatedAt(courses, query), schoolYears, subjects };
    },

    async listCourses(actorId: string, query: CourseListQuery = {}): Promise<CoursePage> {
      const db = await store.read();
      const actor = findUserOrThrow(db, actorId);
      assertValidatedAccount(actor);

      const visible = db.courses.filter((c) => {
        if (actor.role === 'SUPERADMIN') {
          return query.classeId ? c.classeId === query.classeId : true;
        }
        return c.classeId === actor.classeId;
      });

      const search = query.search?.trim().toLocaleLowerCase('fr');
      const baseCourses = visible.map((c) => ({
        ...c,
        anneeScolaire: c.anneeScolaire ?? currentSchoolYear(new Date(c.createdAt)),
        typeRessource: c.typeRessource ?? 'LECON',
        classeNom: db.classes.find((cls) => cls.id === c.classeId)?.nom ?? 'Classe',
      }));
      const schoolYears = [...new Set(baseCourses.map((course) => course.anneeScolaire))].sort().reverse();
      const subjects = [...new Set(baseCourses.map((course) => course.matiere))].sort((left, right) => left.localeCompare(right, 'fr'));
      const courses = baseCourses.filter((course) =>
        (!query.courseId || course.id === query.courseId)
        && (!query.visibility || query.visibility === 'ALL'
          || (query.visibility === 'PUBLIC' ? course.isPublic === true : course.isPublic !== true))
        && (!query.anneeScolaire || course.anneeScolaire === query.anneeScolaire)
        && (!query.matiere || course.matiere === query.matiere)
        && (!query.typeRessource || course.typeRessource === query.typeRessource)
        && (!search || [course.titre, course.description, course.matiere, course.classeNom]
          .some((value) => value.toLocaleLowerCase('fr').includes(search))),
      );
      return { ...paginateByCreatedAt(courses, query), schoolYears, subjects };
    },

    async setCourseVisibility(
      actorId: string,
      courseId: string,
      isPublic: boolean,
    ): Promise<Course> {
      return store.update((db) => {
        const actor = findUserOrThrow(db, actorId);
        assertValidatedAccount(actor);
        if (actor.role !== 'SUPERADMIN') {
          throw new ForbiddenError('Seul le superadmin peut modifier la visibilité publique d’un cours.');
        }
        const course = db.courses.find((candidate) => candidate.id === courseId);
        if (!course) {
          throw new NotFoundError('Cours introuvable.');
        }
        course.isPublic = isPublic;
        return {
          ...course,
          classeNom: db.classes.find((cls) => cls.id === course.classeId)?.nom ?? course.classeNom ?? 'Classe',
        };
      });
    },

    async createCourse(
      actorId: string,
      input: CreateCourseInput,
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
      file: PublicCourseAssetUpload,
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
