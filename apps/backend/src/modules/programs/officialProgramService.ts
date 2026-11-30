import crypto from 'node:crypto';
import { PDFParse } from 'pdf-parse';
import { ForbiddenError, ValidationError } from '@/lib/errors.js';
import type { TeachMeServiceRuntime } from '@/types/services.js';
import { currentSchoolYear, type OfficialProgram, type OfficialProgramChunk, type OfficialProgramSection } from '@teachme/shared';
import type { OfficialProgramStorage } from '@/modules/programs/officalProgramStorage.js';
import { analyzeOfficialProgramPdf } from '@/modules/programs/officialProgramAnalysis.js';
import { resolveCurriculumYouTubeVideo } from '@/modules/programs/youtubeVideoSearch.js';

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

const MEN_TO_TEACHME_CLASS: Record<string, string> = {
    '11eme': 'CP',
    '10eme': 'CE1',
    '9eme': 'CE2',
    '8eme': 'CM1',
    '7eme': 'CM2',
    '6eme': '6e',
    '5eme': '5e',
    '4eme': '4e',
    '3eme': '3e',
};

function teachMeClassName(classLabel: string): string {
    return MEN_TO_TEACHME_CLASS[classLabel.toLowerCase()] ?? displayMenClass(classLabel);
}

function displayMenClass(classLabel: string): string {
    return classLabel
        .replace(/^11eme$/i, '11ème')
        .replace(/^10eme$/i, '10ème')
        .replace(/^9eme$/i, '9ème')
        .replace(/^8eme$/i, '8ème')
        .replace(/^7eme$/i, '7ème')
        .replace(/^6eme$/i, '6ème')
        .replace(/^5eme$/i, '5ème')
        .replace(/^4eme$/i, '4ème')
        .replace(/^3eme$/i, '3ème')
        .replace(/^seconde$/i, 'Seconde')
        .replace(/^premiere/i, 'Première')
        .replace(/^terminale/i, 'Terminale')
        .replace(/-([a-z])$/i, (_, stream: string) => ` ${stream.toUpperCase()}`)
        .replace(/-ose$/i, ' OSE');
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

                await this.runtime.store.update((database) => {
                    for (const classLabel of unique.keys()) {
                        const className = teachMeClassName(classLabel);
                        if (database.classes.some((schoolClass) => normalize(schoolClass.nom) === normalize(className))) continue;
                        const niveau = /^(?:11|10|9|8|7|6|5|4|3)eme$/i.test(classLabel)
                            ? (Number.parseInt(classLabel, 10) >= 7 ? 'Primaire' : 'Collège')
                            : 'Lycée';
                        database.classes.push({
                            id: `cls-men-${normalize(classLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                            nom: className,
                            niveau,
                            createdAt: new Date().toISOString(),
                        });
                    }
                });
                const db = await this.runtime.store.read();
                const results: OfficialProgram[] = [];
                for (const [classLabel, link] of unique) {
                    try {
                        const mappedClassName = teachMeClassName(classLabel);
                        const schoolClass = db.classes.find((candidate) => normalize(candidate.nom) === normalize(mappedClassName));
                        if (!schoolClass) throw new Error(`Classe TeachMe « ${mappedClassName} » introuvable pour ${classLabel}.`);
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
                if (!program.storagePath && !program.sourceUrl) throw new ValidationError('Le PDF doit être téléchargé avant analyse.');
                const { buffer: pdf, recovered } = await this.loadProgramPdf(program);
                const refreshedStoragePath = recovered
                    ? await this.storage.put(program.niveau, program.classeNom, pdf)
                    : program.storagePath;
                const parsedPlan = await analyzeOfficialProgramPdf(pdf, program);
                const enrichedSections = await this.enrichSectionsWithYouTubeVideos(parsedPlan.sections, program.classeNom);
                const plan = { ...parsedPlan, sections: enrichedSections };

                let updated: OfficialProgram;
                await this.runtime.store.update((next) => {
                    const target = next.officialPrograms.find((candidate) => candidate.id === programId);
                    if (!target) throw new ValidationError('Programme officiel introuvable.');
                    updated = {
                        ...target,
                        storagePath: refreshedStoragePath,
                        publicationStatus: 'BROUILLON',
                        plan,
                    };
                    next.officialPrograms = next.officialPrograms.map((candidate) => candidate.id === programId ? updated : candidate);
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

                const alreadyEnriched = target.plan.sections.some((section) => Boolean(section.videoId));
                const sectionsWithVideos = alreadyEnriched
                    ? target.plan.sections
                    : await this.enrichSectionsWithYouTubeVideos(target.plan.sections, schoolClass.nom);

                let updated: OfficialProgram;
                await this.runtime.store.update((next) => {
                    const current = next.officialPrograms.find((candidate) => candidate.id === programId);
                    if (!current?.plan) throw new ValidationError('Plan introuvable.');
                    const nextPlan = { ...current.plan, sections: sectionsWithVideos };
                    next.courses = next.courses.filter((course) => !(course.classeId === schoolClass.id && course.officialProgramId === programId));
                    for (const section of sectionsWithVideos) {
                        next.courses.push({
                            id: `crs-${crypto.randomUUID().slice(0, 8)}`,
                            titre: section.chapitre,
                            matiere: section.matiere,
                            classeId: schoolClass.id,
                            classeNom: schoolClass.nom,
                            anneeScolaire: currentSchoolYear(),
                            typeRessource: 'LECON',
                            chapitre: section.chapitre,
                            description: [section.resume, ...section.objectifs.map((objectif) => `Objectif: ${objectif}`)].join('\n'),
                            auteurNom: 'Programme officiel MEN Madagascar',
                            createdAt: new Date().toISOString(),
                            isPublic: false,
                            illustration: section.illustration,
                            officialProgramId: programId,
                            officialProgramSectionId: section.id,
                            quiz: section.quiz,
                            youtubeSearchUrl: section.youtubeSearchUrl,
                            ...(section.videoId ? { videoId: section.videoId } : {}),
                            ...(section.videoCredit ? { videoCredit: section.videoCredit } : {}),
                            ...(section.videoTitle ? { videoTitle: section.videoTitle } : {}),
                            ...(section.videoDuration ? { videoDuration: section.videoDuration } : {}),
                        });
                    }
                    updated = { ...current, plan: nextPlan, publicationStatus: 'PUBLIEE', publishedAt: new Date().toISOString() };
                    next.officialPrograms = next.officialPrograms.map((candidate) => candidate.id === programId ? updated : candidate);
                });
                return updated!;
            },

            synchronizeAndPublishOfficialPrograms: async (actorId: string): Promise<{ programs: OfficialProgram[]; publishedCount: number; coursesCreated: number }> => {
                await assertAdmin(actorId);
                const ops = this.operations();
                const currentDb = await this.runtime.store.read();
                const existingIndexed = currentDb.officialPrograms.filter((program) => program.status === 'INDEXE');
                const programs = existingIndexed.length > 0
                    ? currentDb.officialPrograms
                    : await ops.synchronizeOfficialPrograms(actorId);

                let publishedCount = 0;
                const finalPrograms: OfficialProgram[] = [];
                for (const program of programs) {
                    if (program.status !== 'INDEXE') {
                        finalPrograms.push(program);
                        continue;
                    }
                    try {
                        let current = program;
                        if (!current.plan || current.plan.sections.every((section) => !section.videoId)) {
                            current = await ops.analyzeOfficialProgram(actorId, current.id);
                        }
                        if (current.publicationStatus !== 'VALIDEE' && current.publicationStatus !== 'PUBLIEE') {
                            current = await ops.validateOfficialProgram(actorId, current.id);
                        }
                        if (current.publicationStatus === 'VALIDEE') {
                            current = await ops.publishOfficialProgram(actorId, current.id);
                            publishedCount += 1;
                        } else if (current.publicationStatus === 'PUBLIEE') {
                            // Re-validate and re-publish to refresh courses with matched YouTube videos if needed.
                            await this.runtime.store.update((next) => {
                                const target = next.officialPrograms.find((candidate) => candidate.id === current.id);
                                if (target) target.publicationStatus = 'VALIDEE';
                            });
                            current = await ops.publishOfficialProgram(actorId, current.id);
                            publishedCount += 1;
                        }
                        finalPrograms.push(current);
                    } catch {
                        finalPrograms.push(program);
                    }
                }
                const afterDb = await this.runtime.store.read();
                const coursesCreated = afterDb.courses.filter((course) => Boolean(course.officialProgramId)).length;
                return { programs: finalPrograms, publishedCount, coursesCreated };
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
                const { buffer } = await this.loadProgramPdf(program);
                return { buffer, name: program.downloadName };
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

            submitChapterPretest: async (actorId: string, programId: string, chapterId: string, answers: number[]): Promise<{ progress: import('@teachme/shared').LearningProgress; score: number; passed: boolean }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId && candidate.publicationStatus === 'PUBLIEE');
                if (!program?.plan || actor.classeId !== program.classeId) throw new ForbiddenError('Ce programme n’est pas publié pour votre classe.');
                const section = program.plan.sections.find((candidate) => candidate.id === chapterId);
                const questions = section?.pretest ?? [];
                if (!section || questions.length === 0 || answers.length !== questions.length) throw new ValidationError('Le pré-test de ce chapitre est incomplet.');
                const score = Math.round(answers.reduce((total, answer, index) => total + (answer === questions[index]?.correctIndex ? 1 : 0), 0) * 100 / questions.length);
                const passed = score >= 60;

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
                return { progress: publicProgress!, score, passed };
            },

            submitChapterQuiz: async (actorId: string, programId: string, chapterId: string, answers: number[], notes: string): Promise<{ progress: import('@teachme/shared').LearningProgress; score: number }> => {
                const db = await this.runtime.store.read();
                const actor = this.runtime.findUserOrThrow(db, actorId);
                const program = db.officialPrograms.find((candidate) => candidate.id === programId && candidate.publicationStatus === 'PUBLIEE');
                if (!program?.plan || actor.classeId !== program.classeId) throw new ForbiddenError('Ce programme n’est pas publié pour votre classe.');
                const section = program.plan.sections.find((candidate) => candidate.id === chapterId);
                const questions = section?.quiz ?? [];
                if (!section || questions.length === 0 || answers.length !== questions.length) throw new ValidationError('Le quiz de ce chapitre est incomplet.');
                const score = Math.round(answers.reduce((total, answer, index) => total + (answer === questions[index]?.correctIndex ? 1 : 0), 0) * 100 / questions.length);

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
                return { progress: publicProgress!, score };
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
        const mappedClassName = teachMeClassName(classLabel);
        const database = await this.runtime.store.read();
        const schoolClass = database.classes.find((candidate) => normalize(candidate.nom) === normalize(mappedClassName));
        const classeId = schoolClass?.id ?? `class-official-${classLabel}`;
        const classeNom = displayMenClass(classLabel);
        const now = new Date().toISOString();
        let result: OfficialProgram | undefined;
        await this.runtime.store.update((db) => {
            const existing = db.officialPrograms.find((candidate) => candidate.classeId === classeId && candidate.classeNom === classeNom);
            const id = existing?.id ?? `official-${normalize(classLabel).toLowerCase().replace(/-/g, '')}`;
            result = existing ? { ...existing, sourceUrl, updatedAt: now, status: 'EN_ATTENTE', error: error instanceof Error ? error.message : 'Erreur de synchronisation.' } : {
                id, classeId, classeNom, niveau: schoolClass?.niveau ?? 'Autre', sourceUrl,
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
        const existing = (await this.runtime.store.read()).officialPrograms.find((candidate) => candidate.classeId === classeId && candidate.classeNom === classeNom);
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
            db.officialPrograms = db.officialPrograms.filter((candidate) => !(candidate.classeId === classeId && candidate.classeNom === classeNom));
            db.officialPrograms.push(program);
            db.officialProgramChunks = db.officialProgramChunks.filter((chunk) => chunk.programId !== programId);
            db.officialProgramChunks.push(...chunks.map((chunk) => ({ ...chunk, programId: programId })));
        });
        return program!;
    }

    private async loadProgramPdf(program: OfficialProgram): Promise<{ buffer: Buffer; recovered: boolean }> {
        try {
            if (program.storagePath) {
                return { buffer: await this.storage.get(program.storagePath), recovered: false };
            }
        } catch (storageError) {
            if (!program.sourceUrl) throw storageError;
        }
        if (!program.sourceUrl) {
            throw new ValidationError('Le PDF du programme officiel est indisponible.');
        }
        const response = await fetch(program.sourceUrl, { redirect: 'follow', signal: AbortSignal.timeout(45_000) });
        if (!response.ok) {
            throw new ValidationError(`Le PDF du MEN est temporairement indisponible (HTTP ${response.status}).`);
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.subarray(0, 4).equals(Buffer.from('%PDF'))) {
            throw new ValidationError('Le lien officiel ne retourne pas un PDF valide.');
        }
        return { buffer, recovered: true };
    }

    private async enrichSectionsWithYouTubeVideos(
        sections: OfficialProgramSection[],
        classeNom: string,
    ): Promise<OfficialProgramSection[]> {
        const enriched = [...sections];
        const concurrency = 6;
        const deadline = Date.now() + 12_000;
        for (let index = 0; index < enriched.length; index += concurrency) {
            if (Date.now() >= deadline) break;
            const batch = enriched.slice(index, index + concurrency);
            const resolved = await Promise.all(
                batch.map(async (section) => {
                    if (section.videoId) return section;
                    const match = await resolveCurriculumYouTubeVideo({
                        matiere: section.matiere,
                        chapitre: section.chapitre,
                        classeNom,
                    });
                    if (!match) return section;
                    return {
                        ...section,
                        videoId: match.videoId,
                        videoTitle: match.videoTitle,
                        videoCredit: match.videoCredit,
                        videoDuration: match.videoDuration,
                        youtubeSearchUrl: match.youtubeWatchUrl,
                    };
                }),
            );
            for (let offset = 0; offset < resolved.length; offset += 1) {
                enriched[index + offset] = resolved[offset]!;
            }
        }
        return enriched;
    }
}
