import crypto from 'node:crypto';
import { ForbiddenError, ValidationError } from '../errors.js';
import type { Course } from '@teachme/shared';
import type { TeachMeServiceRuntime } from './teachmeService.runtime.js';

export class CourseService {
  constructor(private readonly runtime: TeachMeServiceRuntime) {}

  operations() {
    const { store, findUserOrThrow, assertValidatedAccount } = this.runtime;
    return {
    async listPublicCourses(): Promise<Course[]> {
      const db = await store.read();
      return db.courses
        .filter((course) => course.isPublic === true)
        .map((course) => ({
          ...course,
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
    };
  }
}
