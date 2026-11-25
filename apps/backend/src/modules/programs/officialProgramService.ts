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

            downloadOfficialProgram: async (actorId: string, programId: string): Promise<{ buffer: Buffer; name: string }> => {
                await assertAdmin(actorId);
                const db = await this.runtime.store.read();
                const program = db.officialPrograms.find((candidate) => candidate.id === programId);
                if (!program) throw new ValidationError('Programme officiel introuvable.');
                return { buffer: await this.storage.get(program.storagePath), name: program.downloadName };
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
            };
            db.officialPrograms = db.officialPrograms.filter((candidate) => candidate.classeId !== classeId);
            db.officialPrograms.push(program);
            db.officialProgramChunks = db.officialProgramChunks.filter((chunk) => chunk.classeId !== classeId);
            db.officialProgramChunks.push(...chunks.map((chunk) => ({ ...chunk, programId: programId })));
        });
        return program!;
    }
}
