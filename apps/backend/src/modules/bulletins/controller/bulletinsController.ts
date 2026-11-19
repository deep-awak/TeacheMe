import { DepositBulletinSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '../../../types/apiRouteContext.js';

export function createBulletinsController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    list: async (req, res) => {
      const bulletins = await service.listBulletinSummaries(req.userId ?? '');
      res.json({ bulletins });
    },
    deposit: async (req, res) => {
      const normalizedBody = {
        ...req.body,
        redoublement: req.body.redoublement === 'true' || req.body.redoublement === true,
        consentementChiffrement:
          req.body.consentementChiffrement === 'true' || req.body.consentementChiffrement === true,
        consentementProfil:
          req.body.consentementProfil === 'true' || req.body.consentementProfil === true,
      };
      const input = parseOrThrow(DepositBulletinSchema, normalizedBody);
      const attachment = req.file
        ? { originalName: req.file.originalname, buffer: req.file.buffer }
        : undefined;
      const bulletin = await service.depositBulletin(req.userId ?? '', input, attachment);
      res.status(201).json({ bulletin });
    },
    decrypt: async (req, res) => {
      const bulletin = await service.decryptBulletinAsSuperadmin(req.userId ?? '', String(req.params.id));
      res.json({ bulletin });
    },
    listAudits: async (req, res) => {
      const audits = await service.listBulletinAudits(req.userId ?? '');
      res.json({ audits });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
