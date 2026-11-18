import { z } from 'zod';
import { ValidationError } from '../errors.js';
import { CreateLibraryFolderSchema, MoveLibraryResourceSchema, ShareResourceSchema } from '@teachme/shared';
import type { ApiRouteContext } from './apiRouteContext.js';

export function registerLibraryRoutes(context: ApiRouteContext): void {
  const { router, service, upload, requireAuth, parseOrThrow, wrap } = context;

  // Library
  router.get(
    '/library',
    requireAuth,
    wrap(async (req, res) => {
      const data = await service.listResources(req.userId ?? '');
      res.json(data);
    }),
  );

  router.post(
    '/library/folders',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(CreateLibraryFolderSchema, req.body);
      const folder = await service.createLibraryFolder(req.userId ?? '', input);
      res.status(201).json({ folder });
    }),
  );

  router.patch(
    '/library/:id/folder',
    requireAuth,
    wrap(async (req, res) => {
      const { folderId } = parseOrThrow(MoveLibraryResourceSchema, req.body);
      await service.moveResourceToFolder(req.userId ?? '', String(req.params.id), folderId);
      res.json({ ok: true });
    }),
  );

  router.post(
    '/library',
    requireAuth,
    upload.single('file'),
    wrap(async (req, res) => {
      const meta = parseOrThrow(
        z.object({
          titre: z.string().trim().min(2, 'Titre requis').max(120),
          matiere: z.string().trim().min(2, 'Matière requise').max(60),
          courseId: z.string().optional().nullable(),
          folderId: z.string().optional().nullable(),
        }),
        req.body,
      );

      let buffer: Buffer;
      let originalName: string;
      let mimeType: string;

      if (req.file) {
        buffer = req.file.buffer;
        originalName = req.file.originalname;
        mimeType = req.file.mimetype;
      } else if (typeof req.body.noteContent === 'string' && req.body.noteContent.trim().length > 0) {
        buffer = Buffer.from(req.body.noteContent.trim(), 'utf8');
        originalName = `${meta.titre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
        mimeType = 'text/plain';
      } else {
        throw new ValidationError('Veuillez joindre un fichier (PDF, Office, Vidéo) ou saisir une note.');
      }

      const resource = await service.uploadResource(req.userId ?? '', {
        titre: meta.titre,
        matiere: meta.matiere,
        courseId: meta.courseId ? meta.courseId : null,
        folderId: meta.folderId ? meta.folderId : null,
        originalName,
        mimeType,
        buffer,
      });
      res.status(201).json({ resource });
    }),
  );

  router.post(
    '/library/:id/share',
    requireAuth,
    wrap(async (req, res) => {
      const input = parseOrThrow(ShareResourceSchema, req.body);
      const resource = await service.shareResource(
        req.userId ?? '',
        String(req.params.id),
        input.destinataireIdentifiant,
      );
      res.json({ resource });
    }),
  );

  router.get(
    '/library/:id/download',
    requireAuth,
    wrap(async (req, res) => {
      const file = await service.downloadResource(req.userId ?? '', String(req.params.id));
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.fileName)}"`);
      res.send(file.buffer);
    }),
  );

  router.delete(
    '/library/:id',
    requireAuth,
    wrap(async (req, res) => {
      await service.deleteResource(req.userId ?? '', String(req.params.id));
      res.json({ ok: true });
    }),
  );

}
