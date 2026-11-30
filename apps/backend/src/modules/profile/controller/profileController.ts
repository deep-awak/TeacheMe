import { LeaderboardQuerySchema, UpdateProfileSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';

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
    getDashboard: async (req, res) => {
      const insights = await service.getDashboardInsights(req.userId ?? '');
      res.json({ insights });
    },
    getLeaderboard: async (req, res) => {
      const query = parseOrThrow(LeaderboardQuerySchema, req.query);
      const leaderboard = await service.getLeaderboard(req.userId ?? '', query);
      res.json({ leaderboard });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
