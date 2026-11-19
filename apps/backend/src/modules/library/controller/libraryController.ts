import { z } from 'zod';
import { ValidationError } from '@/lib/errors.js';
import { CreateLibraryFolderSchema, MoveLibraryResourceSchema, ShareResourceSchema } from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

export function createLibraryController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    list: async (req, res) => {
      const query = parseOrThrow(CursorPaginationSchema.extend({
        scope: z.enum(['owned', 'shared']).default('owned'),
        folderId: z.string().trim().min(1).optional(),
      }), req.query);
      const data = await service.listResources(req.userId ?? '', query);
      res.json(data);
    },
    createFolder: async (req, res) => {
      const input = parseOrThrow(CreateLibraryFolderSchema, req.body);
      const folder = await service.createLibraryFolder(req.userId ?? '', input);
      res.status(201).json({ folder });
    },
    moveResource: async (req, res) => {
      const { folderId } = parseOrThrow(MoveLibraryResourceSchema, req.body);
      await service.moveResourceToFolder(req.userId ?? '', String(req.params.id), folderId);
      res.json({ ok: true });
    },
    upload: async (req, res) => {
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
    },
    share: async (req, res) => {
      const input = parseOrThrow(ShareResourceSchema, req.body);
      const resource = await service.shareResource(
        req.userId ?? '',
        String(req.params.id),
        input.destinataireIdentifiant,
      );
      res.json({ resource });
    },
    download: async (req, res) => {
      const file = await service.downloadResource(req.userId ?? '', String(req.params.id));
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.fileName)}"`);
      res.send(file.buffer);
    },
    delete: async (req, res) => {
      await service.deleteResource(req.userId ?? '', String(req.params.id));
      res.json({ ok: true });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
