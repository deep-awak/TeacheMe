import { UpdateProfileSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '../../../types/apiRouteContext.js';

export function createProfileController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    update: async (req, res) => {
      const input = parseOrThrow(UpdateProfileSchema, req.body);
      const user = await service.updateProfile(req.userId ?? '', input);
      res.json({ user });
    },
    getLearning: async (req, res) => {
      const learning = await service.getProfileLearning(req.userId ?? '');
      res.json({ learning });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
