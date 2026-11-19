import { z } from 'zod';
import type { ApiController, ApiControllerContext } from '../../../types/apiRouteContext.js';

export function createAssessmentsController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    list: async (req, res) => {
      const assessments = await service.listClassAssessments(req.userId ?? '');
      res.json({ assessments });
    },
    submit: async (req, res) => {
      const { answers } = parseOrThrow(
        z.object({ answers: z.array(z.number().int().min(0).max(5)).min(1).max(20) }),
        req.body,
      );
      const assessment = await service.submitAssessment(
        req.userId ?? '',
        String(req.params.id),
        answers,
      );
      res.json({ assessment });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
