import { CourseResourceTypeSchema, CreateCourseSchema } from '@teachme/shared';
import { z } from 'zod';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

export function createCoursesController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    listPublic: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        courseId: z.string().trim().min(1).optional(),
        search: z.string().trim().max(100).optional(),
        classeId: z.string().trim().min(1).optional(),
        anneeScolaire: z.string().regex(/^\d{4}-\d{4}$/).optional(),
        matiere: z.string().trim().max(60).optional(),
        typeRessource: CourseResourceTypeSchema.optional(),
      }), req.query);
      const courses = await service.listPublicCourses(query);
      res.json({ courses });
    },
    list: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        courseId: z.string().trim().min(1).optional(),
        search: z.string().trim().max(100).optional(),
        classeId: z.string().trim().min(1).optional(),
        anneeScolaire: z.string().regex(/^\d{4}-\d{4}$/).optional(),
        matiere: z.string().trim().max(60).optional(),
        typeRessource: CourseResourceTypeSchema.optional(),
      }), req.query);
      const courses = await service.listCourses(req.userId ?? '', query);
      res.json({ courses });
    },
    create: async (req, res) => {
      const input = parseOrThrow(CreateCourseSchema, req.body);
      const course = await service.createCourse(req.userId ?? '', input);
      res.status(201).json({ course });
    },
    uploadAsset: async (req, res) => {
      if (!req.file) {
        res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Sélectionnez un fichier à publier.' });
        return;
      }
      const course = await service.uploadPublicCourseAsset(
        req.userId ?? '',
        String(req.params.id),
        { originalName: req.file.originalname, buffer: req.file.buffer },
      );
      res.status(201).json({ course });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
