import { z } from 'zod';
import type { ApiController, ApiControllerContext } from '@/types/apiRouteContext.js';

export function createOfficialProgramController(context: ApiControllerContext) {
    const { service, parseOrThrow } = context;
    return {
        list: async (req, res) => {
            res.json({ programs: await service.listOfficialPrograms(req.userId ?? '') });
        },
        synchronize: async (req, res) => {
            const programs = await service.synchronizeOfficialPrograms(req.userId ?? '');
            res.json({ programs });
        },
        upload: async (req, res) => {
            const classeId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.classeId ?? ''));
            if (!req.file) throw new Error('Aucun fichier PDF fourni.');
            const program = await service.uploadOfficialProgram(req.userId ?? '', classeId, req.file.originalname, req.file.buffer);
            res.status(201).json({ program });
        },
        searchContext: async (req, res) => {
            const query = parseOrThrow(z.object({
                classeId: z.string().trim().min(1).max(120),
                matiere: z.string().trim().min(1).max(100).optional(),
                query: z.string().trim().min(1).max(300),
            }), req.query);
            const chunks = await service.searchOfficialProgram(query.classeId, query.matiere ?? null, query.query);
            res.json({ chunks });
        },
        download: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const result = await service.downloadOfficialProgram(req.userId ?? '', programId);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${result.name.replace(/[^a-zA-Z0-9_. -]/g, '_')}"`);
            res.send(result.buffer);
        },
    } satisfies Record<string, ApiController>;
}
