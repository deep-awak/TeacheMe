import { DepositBulletinSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerBulletinsRoutes(context: ApiRouteContext): void {
  const { router, service, upload, requireAuth, parseOrThrow, wrap } = context;

  // Bulletins chiffrés AES-256-GCM
  router.get(
    '/bulletins',
    requireAuth,
    wrap(async (req, res) => {
      const bulletins = await service.listBulletinSummaries(req.userId ?? '');
      res.json({ bulletins });
    }),
  );

  router.post(
    '/bulletins',
    requireAuth,
    upload.single('attachment'),
    wrap(async (req, res) => {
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
    }),
  );

  router.post(
    '/bulletins/:id/decrypt',
    requireAuth,
    wrap(async (req, res) => {
      const bulletin = await service.decryptBulletinAsSuperadmin(req.userId ?? '', String(req.params.id));
      res.json({ bulletin });
    }),
  );

  router.get(
    '/bulletins/audits',
    requireAuth,
    wrap(async (req, res) => {
      const audits = await service.listBulletinAudits(req.userId ?? '');
      res.json({ audits });
    }),
  );

}
