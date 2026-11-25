import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';

export function createPublicController(context: ApiControllerContext) {
  const { service } = context;
  const controller = {
    health: async (_req, res) => {
      res.json({ ok: true, service: 'teachme-api' });
    },
    listClasses: async (_req, res) => {
      const classes = await service.listClasses();
      res.json({ classes });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
