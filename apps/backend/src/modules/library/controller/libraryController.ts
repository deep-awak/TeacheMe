import { z } from 'zod';
import { ValidationError } from '@/lib/errors.js';
import {
  CreateLibraryFolderSchema,
  MoveLibraryResourceSchema,
  ResourceVisibilitySchema,
  ShareResourceSchema,
  UpdateLibraryFolderSchema,
  UpdateLibraryResourceSchema,
  UpdateResourceVisibilitySchema,
} from '@teachme/shared';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';
import { CursorPaginationSchema } from '@/validators/cursorPagination.js';

function parseSharedIdentsField(raw: unknown): string[] | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // fallback to comma-split
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return undefined;
}

export function createLibraryController(context: ApiControllerContext) {
  const { service, parseOrThrow } = context;
  const controller = {
    list: async (req, res) => {
      const query = parseOrThrow(
        CursorPaginationSchema.extend({
          scope: z.enum(['owned', 'shared', 'public']).default('owned'),
          folderId: z.string().trim().min(1).optional(),
          search: z.string().trim().max(100).optional(),
        }),
        req.query,
      );
      const data = await service.listResources(req.userId ?? '', query);
      res.json(data);
    },

    listRecipients: async (req, res) => {
      const query = parseOrThrow(
        z.object({
          search: z.string().trim().max(80).optional(),
        }),
        req.query,
      );
      const recipients = await service.listLibraryRecipients(req.userId ?? '', query.search);
      res.json({ recipients });
    },

    createFolder: async (req, res) => {
      const input = parseOrThrow(CreateLibraryFolderSchema, req.body);
      const folder = await service.createLibraryFolder(req.userId ?? '', input);
      res.status(201).json({ folder });
    },

    updateFolder: async (req, res) => {
      const input = parseOrThrow(UpdateLibraryFolderSchema, req.body);
      const folder = await service.updateLibraryFolder(
        req.userId ?? '',
        String(req.params.folderId),
        input,
      );
      res.json({ folder });
    },

    deleteFolder: async (req, res) => {
      await service.deleteLibraryFolder(req.userId ?? '', String(req.params.folderId));
      res.json({ ok: true });
    },

    upload: async (req, res) => {
      const meta = parseOrThrow(
        z.object({
          titre: z.string().trim().min(2, 'Titre requis').max(120),
          matiere: z.string().trim().min(2, 'Matière requise').max(60),
          courseId: z.string().optional().nullable(),
          folderId: z.string().optional().nullable(),
          visibility: ResourceVisibilitySchema.optional(),
        }),
        req.body,
      );

      const sharedWithIdentifiants = parseSharedIdentsField(
        (req.body as Record<string, unknown>).sharedWithIdentifiants,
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
        throw new ValidationError(
          'Veuillez joindre un fichier (PDF, Office, Vidéo, Audio) ou saisir une note.',
        );
      }

      const resource = await service.uploadResource(req.userId ?? '', {
        titre: meta.titre,
        matiere: meta.matiere,
        courseId: meta.courseId ? meta.courseId : null,
        folderId: meta.folderId ? meta.folderId : null,
        visibility: meta.visibility,
        sharedWithIdentifiants,
        originalName,
        mimeType,
        buffer,
      });
      res.status(201).json({ resource });
    },

    updateResource: async (req, res) => {
      const input = parseOrThrow(UpdateLibraryResourceSchema, req.body);
      const resource = await service.updateResource(
        req.userId ?? '',
        String(req.params.id),
        input,
      );
      res.json({ resource });
    },

    moveResource: async (req, res) => {
      const { folderId } = parseOrThrow(MoveLibraryResourceSchema, req.body);
      await service.moveResourceToFolder(req.userId ?? '', String(req.params.id), folderId);
      res.json({ ok: true });
    },

    updateVisibility: async (req, res) => {
      const input = parseOrThrow(UpdateResourceVisibilitySchema, req.body);
      const resource = await service.updateResourceVisibility(
        req.userId ?? '',
        String(req.params.id),
        input,
      );
      res.json({ resource });
    },

    share: async (req, res) => {
      const input = parseOrThrow(ShareResourceSchema, req.body);
      const recipients = [
        ...(input.destinataireIdentifiant ? [input.destinataireIdentifiant] : []),
        ...(input.destinataireIdentifiants ?? []),
      ];
      const resource = await service.shareResource(
        req.userId ?? '',
        String(req.params.id),
        recipients,
      );
      res.json({ resource });
    },

    unshare: async (req, res) => {
      const resource = await service.unshareResource(
        req.userId ?? '',
        String(req.params.id),
        String(req.params.userId),
      );
      res.json({ resource });
    },

    download: async (req, res) => {
      const query = parseOrThrow(
        z.object({
          disposition: z.enum(['attachment', 'inline']).default('attachment'),
        }),
        req.query,
      );
      const file = await service.downloadResourceStream(req.userId ?? '', String(req.params.id));
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `${query.disposition}; filename="${encodeURIComponent(file.fileName)}"`,
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      if (file.sizeBytes > 0) {
        res.setHeader('Content-Length', String(file.sizeBytes));
      }
      file.stream.pipe(res);
    },

    delete: async (req, res) => {
      await service.deleteResource(req.userId ?? '', String(req.params.id));
      res.json({ ok: true });
    },
  } satisfies Record<string, ApiController>;
  return controller;
}
