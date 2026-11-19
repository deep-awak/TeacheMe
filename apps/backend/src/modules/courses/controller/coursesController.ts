import { CreateCourseSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '../../../types/apiRouteContext.js';

export function createCoursesController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    listPublic: async (_req, res) => {
      const courses = await service.listPublicCourses();
      res.json({ courses });
    },
    list: async (req, res) => {
      const classId = typeof req.query.classeId === 'string' ? req.query.classeId : undefined;
      const courses = await service.listCourses(req.userId ?? '', classId);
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
