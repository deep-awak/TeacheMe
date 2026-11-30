import { z } from 'zod';
import { ValidationError } from '@/lib/errors.js';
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
        synchronizeAndPublish: async (req, res) => {
            const result = await service.synchronizeAndPublishOfficialPrograms(req.userId ?? '');
            res.json(result);
        },
        upload: async (req, res) => {
            const classeId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.classeId ?? ''));
            if (!req.file) throw new ValidationError('Aucun fichier PDF fourni.');
            const program = await service.uploadOfficialProgram(req.userId ?? '', classeId, req.file.originalname, req.file.buffer);
            res.status(201).json({ program });
        },
        analyze: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const program = await service.analyzeOfficialProgram(req.userId ?? '', programId);
            res.json({ program });
        },
        validate: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const program = await service.validateOfficialProgram(req.userId ?? '', programId);
            res.json({ program });
        },
        publish: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const program = await service.publishOfficialProgram(req.userId ?? '', programId);
            res.json({ program });
        },
        learningProgress: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const result = await service.getLearningProgress(req.userId ?? '', programId);
            res.json(result);
        },
        chapterPretest: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const chapterId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.chapterId ?? ''));
            const input = parseOrThrow(z.object({ answers: z.array(z.number().int().min(0).max(5)).max(20) }), req.body);
            const result = await service.submitChapterPretest(req.userId ?? '', programId, chapterId, input.answers);
            res.json(result);
        },
        chapterQuiz: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const chapterId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.chapterId ?? ''));
            const input = parseOrThrow(z.object({ answers: z.array(z.number().int().min(0).max(5)).max(20), notes: z.string().max(4000).optional().default('') }), req.body);
            const result = await service.submitChapterQuiz(req.userId ?? '', programId, chapterId, input.answers, input.notes);
            res.json(result);
        },
        chapterNotes: async (req, res) => {
            const programId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.id ?? ''));
            const chapterId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.chapterId ?? ''));
            const input = parseOrThrow(z.object({ notes: z.string().max(4000).default('') }), req.body);
            const result = await service.saveChapterNotes(req.userId ?? '', programId, chapterId, input.notes);
            res.json(result);
        },
        publishedForClass: async (req, res) => {
            const classeId = parseOrThrow(z.string().trim().min(1).max(120), String(req.params.classeId ?? ''));
            const program = await service.getPublishedOfficialProgram(classeId);
            res.json({ program });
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
