import crypto from 'node:crypto';
import { PDFParse } from 'pdf-parse';
import { ForbiddenError, ValidationError } from '@/lib/errors.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import type { OfficialProgram, OfficialProgramChunk } from '@teachme/shared';
import type { OfficialProgramStorage } from '@/modules/programs/officalProgramStorage.js';

export const OFFICIAL_PROGRAM_SOURCE = 'https://www.education.gov.mg/repartition-annuelle-du-programme-scolaire/';

function normalize(value: string): string {
    return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-');
}

function inferClassLabel(href: string, anchorText: string): string | null {
    const compact = (value: string) => normalize(value).replace(/[^A-Z0-9]/g, '');
    const haystack = compact(`${anchorText} ${href}`);
    const candidates = [
        'terminale-ose', 'terminale-a', 'terminale-c', 'terminale-d', 'terminale-l', 'terminale-s',
        'premiere-ose', 'premiere-a', 'premiere-c', 'premiere-d', 'premiere-l', 'premiere-s',
        '11eme', '10eme', '9eme', '8eme', '7eme', '6eme', '5eme', '4eme', '3eme',
        'seconde', 'premiere',
    ];
    for (const candidate of candidates) {
        if (haystack.includes(compact(candidate))) return candidate;
    }
    return null;
}

function chunkText(text: string, programId: string, classeId: string, classeNom: string, niveau: string): OfficialProgramChunk[] {
    const normalized = text.replace(/\r/g, '').replace(/[\t ]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    const pieces = normalized.split(/(?<=\n{2})|(?<=[.!?])\s+(?=[A-Z])/).map((piece) => piece.trim()).filter(Boolean);
    const chunks: string[] = [];
    let current = '';
    for (const piece of pieces) {
        if ((current + ' ' + piece).length > 1800) {
            if (current) chunks.push(current.trim());
            current = piece;
        } else {
            current = current ? `${current} ${piece}` : piece;
        }
    }
    if (current) chunks.push(current.trim());

    return chunks.map((content) => ({
        id: `progchunk-${crypto.randomUUID().slice(0, 12)}`,
        programId,
        classeId,
        classeNom,
        niveau,
        matiere: inferSubject(content),
        content,
    }));
}

function inferSubject(text: string): string | null {
    const subjects = ['MATHEMATIQUES', 'FRANCAIS', 'ANGLAIS', 'PHYSIQUE', 'CHIMIE', 'SVT', 'HISTOIRE', 'GEOGRAPHIE', 'ECONOMIE', 'PHILOSOPHIE', 'INFORMATIQUE'];
    const upper = text.toUpperCase();
    return subjects.find((subject) => upper.includes(subject))?.replace('MATHEMATIQUES', 'Mathématiques').replace('FRANCAIS', 'Français').replace('ANGLAIS', 'Anglais').replace('PHYSIQUE', 'Physique').replace('CHIMIE', 'Chimie').replace('SVT', 'SVT').replace('HISTOIRE', 'Histoire').replace('GEOGRAPHIE', 'Géographie').replace('ECONOMIE', 'Économie').replace('PHILOSOPHIE', 'Philosophie').replace('INFORMATIQUE', 'Informatique') ?? null;
}

export class OfficialProgramService {
    constructor(private runtime: TeachMeServiceRuntime, private storage: OfficialProgramStorage) { }

    operations() {
        const assertAdmin = async (actorId: string) => {
            const db = await this.runtime.store.read();
            const actor = this.runtime.findUserOrThrow(db, actorId);
            if (actor.role !== 'SUPERADMIN') throw new ForbiddenError('Cette action est reservee a l’administrateur.');
        };

        return {
            listOfficialPrograms: async (actorId: string): Promise<OfficialProgram[]> => {
                await assertAdmin(actorId);
                const db = await this.runtime.store.read();
                return db.officialPrograms;
            },

            synchronizeOfficialPrograms: async (actorId: string): Promise<OfficialProgram[]> => {
                await assertAdmin(actorId);
                const response = await fetch(OFFICIAL_PROGRAM_SOURCE, { redirect: 'follow', signal: AbortSignal.timeout(45_000) }).catch((error) => {
                    throw new ValidationError(`Impossible de contacter le MEN: ${error instanceof Error ? error.message : 'erreur reseau'}`);
                });
                if (!response.ok) throw new ValidationError(`Le site du MEN a retourne HTTP ${response.status}.`);
                const html = await response.text();
                const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis)]
                    .map((match) => ({
                        href: new URL(match[1]!.replace(/&amp;/g, '&'), OFFICIAL_PROGRAM_SOURCE).toString(),
                        text: match[2]!.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim(),
                    }))
                    .filter((link) => /^REPARTITION[-\s]/i.test(link.text) && /\.pdf(?:$|[?#])/i.test(link.href));

                const unique = new Map<string, { href: string; text: string }>();
                for (const link of links) {
                    const classLabel = inferClassLabel(link.href, link.text);
                    if (classLabel) unique.set(classLabel, link);
                }
                if (unique.size === 0) throw new ValidationError('Aucun lien REPARTITION-[CLASSE] vers un PDF n’a été détecté sur la page du MEN.');

                const db = await this.runtime.store.read();
                const results: OfficialProgram[] = [];
                for (const [classLabel, link] of unique) {
                    try {
                        const schoolClass = db.classes.find((candidate) => normalize(candidate.nom).includes(normalize(classLabel)) || normalize(classLabel).includes(normalize(candidate.nom)))
                            ?? { id: `class-official-${classLabel}`, nom: classLabel.toUpperCase(), niveau: classLabel.includes('terminale') ? 'Lycee' : 'College' };
                        results.push(await this.importPdf(actorId, schoolClass.id, schoolClass.nom, schoolClass.niveau ?? 'Autre', link.href));
                    } catch (error) {
                        results.push(await this.setError(actorId, classLabel, link.href, error));
                    }
                }
                return results;
            },

            uploadOfficialProgram: async (actorId: string, classeId: string, fileName: string, buffer: Buffer): Promise<OfficialProgram> => {
                await assertAdmin(actorId);
                const db = await this.runtime.store.read();
                const schoolClass = db.classes.find((candidate) => candidate.id === classeId);
                if (!schoolClass) throw new ValidationError('Classe introuvable.');
                if (!/^%PDF/.test(buffer.subarray(0, 4).toString('ascii'))) throw new ValidationError('Le fichier fourni n’est pas un PDF valide.');
                return this.importPdf(actorId, schoolClass.id, schoolClass.nom, schoolClass.niveau ?? 'Autre', null, fileName, buffer);
            },

            analyzeOfficialProgram: async (actorId: string, programId: string): Promise<OfficialProgram> => {
                await assertAdmin(actorId);
                const db = await this.runtime.store.read();
                const program = db.officialPrograms.find((candidate) => candidate.id === programId);
                if (!program) throw new ValidationError('Programme officiel introuvable.');
                if (!program.storagePath) throw new ValidationError('Le PDF doit être téléchargé avant analyse.');

                const chunks = db.officialProgramChunks.filter((chunk) => chunk.programId === programId);
                const grouped = new Map<string, typeof chunks>();
                for (const chunk of chunks) {
                    const matiere = chunk.matiere ?? 'Programme transversal';
                    const existing = grouped.get(matiere) ?? [];
                    existing.push(chunk);
                    grouped.set(matiere, existing);
                }

                const sections = [...grouped.entries()].slice(0, 30).map(([matiere, matiereChunks], index) => {
                    const text = matiereChunks.map((chunk) => chunk.content).join(' ').replace(/\s+/g, ' ').trim();
                    const sentences = text.match(/[^.!?]{12,160}[.!?]/g) ?? [];
                    const objectifs = [...new Set(sentences.map((sentence) => sentence.trim()).filter(Boolean))].slice(0, 4);
                    const chapitre = objectifs[0]?.replace(/\b(MATIERE|TRIMESTRE|BIMESTRE|CHAPITRE)\b[^:]*:?/gi, '').trim().slice(0, 120) || `${matiere} — Programme officiel`;
                    const illustration = (index % 3 === 0 ? 'fractions' : index % 3 === 1 ? 'equations' : 'mouvement') as 'fractions' | 'equations' | 'mouvement';
                    return {
                        id: `section-${crypto.randomUUID().slice(0, 10)}`,
                        matiere,
                        chapitre,
                        objectifs: objectifs.length > 0 ? objectifs : [`Étudier les notions principales de ${matiere}.`, `Appliquer les compétences attendues du programme officiel.`],
                        resume: text.slice(0, 900),
                        illustration,
                        quiz: [{
                            question: `Quelle compétence est travaillée dans cette partie de ${matiere} ?`,
                            options: ['Comprendre et appliquer les notions du chapitre', 'Mémoriser une information sans démonstration', 'Ignorer les objectifs du programme'],
                            correctIndex: 0,
                        }],
                        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${matiere} ${chapitre} cours Madagascar ${program.classeNom}`)}`,
                    };
                });

                let updated: OfficialProgram;
                await this.runtime.store.update((db) => {
                    const target = db.officialPrograms.find((candidate) => candidate.id === programId);
                    if (!target) throw new ValidationError('Programme officiel introuvable.');
                    updated = {
                        ...target,
                        publicationStatus: 'BROUILLON',
                        plan: {
                            title: `Programme interactif — ${target.classeNom}`,
                            trimestre: 'Répartition annuelle officielle',
                            sections,
                        },
                    };
                    db.officialPrograms = db.officialPrograms.map((candidate) => candidate.id === programId ? updated : candidate);
                });
                return updated!;
            },

            validateOfficialProgram: async (actorId: string, programId: string): Promise<OfficialProgram> => {
                await assertAdmin(actorId);
                let updated: OfficialProgram;
                await this.runtime.store.update((db) => {
                    const target = db.officialPrograms.find((candidate) => candidate.id === programId);
                    if (!target?.plan) throw new ValidationError('Analysez le programme avant sa validation.');
                    updated = { ...target, publicationStatus: 'VALIDEE' };
                    db.officialPrograms = db.officialPrograms.map((candidate) => candidate.id === programId ? updated : candidate);
                });
                return updated!;
            },

            publishOfficialProgram: async (actorId: string, programId: string): Promise<OfficialProgram> => {
                await assertAdmin(actorId);
                const db = await this.runtime.store.read();
                const target = db.officialPrograms.find((candidate) => candidate.id === programId);
                if (!target?.plan) throw new ValidationError('Analysez le programme avant publication.');
                if (target.publicationStatus !== 'VALIDEE') throw new ValidationError('Le programme doit être validé par l’administrateur avant publication.');

                const schoolClass = db.classes.find((candidate) => candidate.id === target.classeId)
                    ?? db.classes.find((candidate) => candidate.nom.toLowerCase() === target.classeNom.toLowerCase());
                if (!schoolClass) throw new ValidationError(`La classe « ${target.classeNom} » n’existe pas dans TeachMe.`);

                let updated: OfficialProgram;
                await this.runtime.store.update((next) => {
                    const current = next.officialPrograms.find((candidate) => candidate.id === programId);
                    if (!current?.plan) throw new ValidationError('Plan introuvable.');
                    next.courses = next.courses.filter((course) => !(course.classeId === schoolClass.id && course.officialProgramId === programId));
                    for (const section of current.plan.sections) {
                        next.courses.push({
                            id: `crs-${crypto.randomUUID().slice(0, 8)}`,
                            titre: section.chapitre,
                            matiere: section.matiere,
                            classeId: schoolClass.id,
                            classeNom: schoolClass.nom,
                            anneeScolaire: new Date().getFullYear() >= 8 ? `${new Date().getFullYear()}-${new Date().getFullYear() + 1}` : `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
                            typeRessource: 'LECON',
                            chapitre: section.chapitre,
                            description: [section.resume, ...section.objectifs.map((objectif) => `Objectif: ${objectif}`)].join('\n'),
                            auteurNom: 'Programme officiel MEN Madagascar',
                            createdAt: new Date().toISOString(),
                            isPublic: true,
                            illustration: section.illustration,
                            officialProgramId: programId,
                            officialProgramSectionId: section.id,
                            quiz: section.quiz,
                            youtubeSearchUrl: section.youtubeSearchUrl,
                        });
                    }
                    updated = { ...current, publicationStatus: 'PUBLIEE', publishedAt: new Date().toISOString() };
                    next.officialPrograms = next.officialPrograms.map((candidate) => candidate.id === programId ? updated : candidate);
                });
                return updated!;
            },

            getPublishedOfficialProgram: async (classeId: string): Promise<OfficialProgram | null> => {
                const db = await this.runtime.store.read();
                return db.officialPrograms.find((candidate) => candidate.classeId === classeId && candidate.publicationStatus === 'PUBLIEE') ?? null;
            },

            downloadOfficialProgram: async (actorId: string, programId: string): Promise<{ buffer: Buffer; name: string }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId);
                if (actor.role !== 'SUPERADMIN' && (!program || program.publicationStatus !== 'PUBLIEE' || actor.classeId !== program.classeId)) {
                    throw new ForbiddenError('Seul un programme publié pour votre classe peut être téléchargé.');
                }
                if (!program) throw new ValidationError('Programme officiel introuvable.');
                return { buffer: await this.storage.get(program.storagePath), name: program.downloadName };
            },

            getLearningProgress: async (actorId: string, programId: string): Promise<{ progress: import('@teachme/shared').LearningProgress; leaderboard: import('@teachme/shared').LearningLeaderboardEntry[] }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                if (actor.role === 'SUPERADMIN') throw new ForbiddenError('La progression est réservée aux étudiants.');
                const program = db.officialPrograms.find((candidate) => candidate.id === programId && candidate.publicationStatus === 'PUBLIEE');
                if (!program?.plan || actor.classeId !== program.classeId) throw new ForbiddenError('Ce programme n’est pas publié pour votre classe.');

                let progress = db.learningProgress.find((candidate) => candidate.userId === actorId && candidate.programId === programId);
                if (!progress) {
                    progress = {
                        userId: actorId,
                        programId,
                        xp: 0,
                        weeklyXp: 0,
                        league: 'BRONZE',
                        chapters: program.plan.sections.map((section, index) => ({
                            chapterId: section.id,
                            status: index === 0 ? 'DISPONIBLE' : 'VERROUILLE',
                            pretestPassed: false,
                            quizPassed: false,
                            quizScore: 0,
                            xpEarned: 0,
                            notes: '',
                            completedAt: null,
                        })),
                    };
                    await this.runtime.store.update((next) => next.learningProgress.push(progress!));
                }

                const classmates = db.users.filter((candidate) => candidate.role !== 'SUPERADMIN' && candidate.classeId === actor.classeId);
                const leaderboard: import('@teachme/shared').LearningLeaderboardEntry[] = classmates.map((candidate) => {
                    const candidateProgress = db.learningProgress.find((entry) => entry.userId === candidate.id && entry.programId === programId);
                    const xp = candidateProgress?.xp ?? 0;
                    const weeklyXp = candidateProgress?.weeklyXp ?? 0;
                    return {
                        userId: candidate.id,
                        nomComplet: candidate.nomComplet,
                        identifiant: candidate.identifiant,
                        xp,
                        weeklyXp,
                        league: (xp >= 2000 ? 'PLATINE' : xp >= 1000 ? 'OR' : xp >= 500 ? 'ARGENT' : 'BRONZE') as import('@teachme/shared').LearningProgress['league'],
                    };
                }).sort((left, right) => right.weeklyXp - left.weeklyXp).slice(0, 20);

                const { userId: _userId, ...publicProgress } = progress;
                return { progress: publicProgress, leaderboard };
            },

            submitChapterPretest: async (actorId: string, programId: string, chapterId: string, passed: boolean): Promise<{ progress: import('@teachme/shared').LearningProgress }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId && candidate.publicationStatus === 'PUBLIEE');
                if (!program?.plan || actor.classeId !== program.classeId) throw new ForbiddenError('Ce programme n’est pas publié pour votre classe.');

                let publicProgress: import('@teachme/shared').LearningProgress;
                await this.runtime.store.update((next) => {
                    let stored = next.learningProgress.find((candidate) => candidate.userId === actorId && candidate.programId === programId);
                    if (!stored) throw new ValidationError('Initialisez d’abord votre progression.');
                    const chapterIndex = stored.chapters.findIndex((chapter) => chapter.chapterId === chapterId);
                    if (chapterIndex < 0) throw new ValidationError('Chapitre introuvable.');
                    if (chapterIndex > 0 && stored.chapters[chapterIndex - 1]?.status !== 'TERMINE') throw new ForbiddenError('Terminez le chapitre précédent avant ce pré-test.');
                    stored.chapters[chapterIndex]!.status = passed ? 'DISPONIBLE' : 'VERROUILLE';
                    stored.chapters[chapterIndex]!.pretestPassed = passed;
                    const { userId: _userId, ...rest } = stored;
                    publicProgress = rest;
                });
                return { progress: publicProgress! };
            },

            submitChapterQuiz: async (actorId: string, programId: string, chapterId: string, score: number, notes: string): Promise<{ progress: import('@teachme/shared').LearningProgress }> => {
                if (!Number.isInteger(score) || score < 0 || score > 100) throw new ValidationError('Le score doit être compris entre 0 et 100.');
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId && candidate.publicationStatus === 'PUBLIEE');
                if (!program?.plan || actor.classeId !== program.classeId) throw new ForbiddenError('Ce programme n’est pas publié pour votre classe.');

                let publicProgress: import('@teachme/shared').LearningProgress;
                await this.runtime.store.update((next) => {
                    const stored = next.learningProgress.find((candidate) => candidate.userId === actorId && candidate.programId === programId);
                    if (!stored) throw new ValidationError('Initialisez d’abord votre progression.');
                    const chapterIndex = stored.chapters.findIndex((chapter) => chapter.chapterId === chapterId);
                    if (chapterIndex < 0) throw new ValidationError('Chapitre introuvable.');
                    const chapter = stored.chapters[chapterIndex]!;
                    if (!chapter.pretestPassed) throw new ForbiddenError('Passez le pré-test avant le quiz du chapitre.');
                    if (score < 60) throw new ValidationError('Score insuffisant. Vous devez obtenir au moins 60 %.');
                    const alreadyCompleted = chapter.status === 'TERMINE';
                    chapter.quizPassed = true;
                    chapter.quizScore = score;
                    chapter.notes = notes.trim().slice(0, 4000);
                    chapter.completedAt = chapter.completedAt ?? new Date().toISOString();
                    chapter.status = 'TERMINE';
                    if (!alreadyCompleted) {
                        chapter.xpEarned = 20 + Math.max(0, score - 60);
                        stored.xp += chapter.xpEarned;
                        stored.weeklyXp += chapter.xpEarned;
                        stored.league = stored.xp >= 2000 ? 'PLATINE' : stored.xp >= 1000 ? 'OR' : stored.xp >= 500 ? 'ARGENT' : 'BRONZE';
                        const nextChapter = stored.chapters[chapterIndex + 1];
                        if (nextChapter) nextChapter.status = 'DISPONIBLE';
                    }
                    const { userId: _userId, ...rest } = stored;
                    publicProgress = rest;
                });
                return { progress: publicProgress! };
            },

            saveChapterNotes: async (actorId: string, programId: string, chapterId: string, notes: string): Promise<{ progress: import('@teachme/shared').LearningProgress }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId);
                if (!program || actor.classeId !== program.classeId) throw new ForbiddenError('Programme indisponible pour votre classe.');
                let publicProgress: import('@teachme/shared').LearningProgress;
                await this.runtime.store.update((next) => {
                    const stored = next.learningProgress.find((candidate) => candidate.userId === actorId && candidate.programId === programId);
                    if (!stored) throw new ValidationError('Initialisez d’abord votre progression.');
                    const chapter = stored.chapters.find((candidate) => candidate.chapterId === chapterId);
                    if (!chapter) throw new ValidationError('Chapitre introuvable.');
                    chapter.notes = notes.trim().slice(0, 4000);
                    const { userId: _userId, ...rest } = stored;
                    publicProgress = rest;
                });
                return { progress: publicProgress! };
            },

            searchOfficialProgram: async (classeId: string, matiere: string | null, query: string): Promise<OfficialProgramChunk[]> => {
                const db = await this.runtime.store.read();
                const needle = `${matiere ?? ''} ${query}`.toLowerCase();
                return db.officialProgramChunks
                    .filter((chunk) => chunk.classeId === classeId && (!matiere || !chunk.matiere || chunk.matiere.toLowerCase().includes(matiere.toLowerCase())))
                    .sort((left, right) => {
                        const leftScore = left.content.toLowerCase().split(needle).length;
                        const rightScore = right.content.toLowerCase().split(needle).length;
                        return rightScore - leftScore;
                    })
                    .slice(0, 8);
            },
        };
    }

    private async setError(actorId: string, classLabel: string, sourceUrl: string, error: unknown): Promise<OfficialProgram> {
        const id = `official-${normalize(classLabel).toLowerCase().replace(/-/g, '')}`;
        const now = new Date().toISOString();
        let result: OfficialProgram | undefined;
        await this.runtime.store.update((db) => {
            const existing = db.officialPrograms.find((candidate) => candidate.id === id);
            result = existing ? { ...existing, sourceUrl, updatedAt: now, status: 'EN_ATTENTE', error: error instanceof Error ? error.message : 'Erreur de synchronisation.' } : {
                id, classeId: `class-official-${classLabel}`, classeNom: classLabel.toUpperCase(), niveau: 'Autre', sourceUrl,
                storagePath: '', downloadName: `${classLabel}.pdf`, updatedAt: now, status: 'EN_ATTENTE', extractedTextLength: 0, chunkCount: 0,
                error: error instanceof Error ? error.message : 'Erreur de synchronisation.',
                publicationStatus: 'NON_ANALYSE', plan: null, publishedAt: null,
            };
            db.officialPrograms = db.officialPrograms.filter((candidate) => candidate.id !== id);
            db.officialPrograms.push(result!);
        });
        return result!;
    }

    private async importPdf(actorId: string, classeId: string, classeNom: string, niveau: string, sourceUrl: string | null, fileName?: string, suppliedBuffer?: Buffer): Promise<OfficialProgram> {
        let buffer = suppliedBuffer;
        if (!buffer) {
            const response = await fetch(sourceUrl!, { redirect: 'follow', signal: AbortSignal.timeout(90_000) });
            if (!response.ok) throw new Error(`Telechargement HTTP ${response.status}`);
            buffer = Buffer.from(await response.arrayBuffer());
        }
        if (!/^%PDF/.test(buffer.subarray(0, 4).toString('ascii'))) throw new Error('Le PDF telecharge est invalide.');

        const storagePath = await this.storage.put(niveau, classeNom, buffer);
        const parser = new PDFParse({ data: new Uint8Array(buffer) });
        let extracted = '';
        try {
            const result = await parser.getText({});
            extracted = result.text;
        } finally {
            await parser.destroy();
        }

        const id = `official-${crypto.randomUUID().slice(0, 12)}`;
        const existing = (await this.runtime.store.read()).officialPrograms.find((candidate) => candidate.classeId === classeId);
        const chunks = chunkText(extracted, existing?.id ?? id, classeId, classeNom, niveau);
        let program: OfficialProgram;
        await this.runtime.store.update((db) => {
            const programId = existing?.id ?? id;
            program = {
                id: programId, classeId, classeNom, niveau, sourceUrl,
                storagePath, downloadName: fileName ?? `${classeNom}.pdf`, updatedAt: new Date().toISOString(),
                status: 'INDEXE', extractedTextLength: extracted.length, chunkCount: chunks.length, error: null,
                publicationStatus: existing?.publicationStatus ?? 'NON_ANALYSE', plan: existing?.plan ?? null, publishedAt: existing?.publishedAt ?? null,
            };
            db.officialPrograms = db.officialPrograms.filter((candidate) => candidate.classeId !== classeId);
            db.officialPrograms.push(program);
            db.officialProgramChunks = db.officialProgramChunks.filter((chunk) => chunk.classeId !== classeId);
            db.officialProgramChunks.push(...chunks.map((chunk) => ({ ...chunk, programId: programId })));
        });
        return program!;
    }
}
