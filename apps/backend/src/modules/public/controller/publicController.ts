import type { ApiController, ApiControllerContext } from '../../../types/apiRouteContext.js';
import { fetchMinistryNews } from '../../community/service/publicEducationSources.js';

export function createPublicController(context: ApiControllerContext) {
  const { service } = context;
  const controller = {
    health: async (_req, res) => {
      res.json({ ok: true, service: 'teachme-api' });
    },
    ministryNews: async (_req, res) => {
      const news = await fetchMinistryNews();
      res.json({ news });
    },
    listClasses: async (_req, res) => {
      const classes = await service.listClasses();
      res.json({ classes });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
