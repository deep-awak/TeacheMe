import { CreateCourseSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerCoursesRoutes(context: ApiRouteContext): void {
  const { router, service, requireAuth, parseOrThrow, wrap } = context;

  // Courses
  router.get(
    '/courses/public',
    wrap(async (_req, res) => {
      const courses = await service.listPublicCourses();
      res.json({ courses });
    }),
  );

  router.get(
    '/courses',
    requireAuth,
    wrap(async (req, res) => {
      const classId = typeof req.query.classeId === 'string' ? req.query.classeId : undefined;
      const courses = await service.listCourses(req.userId ?? '', classId);
      res.json({ courses });
    }),
  );

  router.post(
    '/courses',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateCourseSchema, req.body);
      const course = await service.createCourse(req.userId ?? '', input);
      res.status(201).json({ course });
    }),
  );

}
