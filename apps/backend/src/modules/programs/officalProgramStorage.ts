import fs from 'node:fs/promises';
import path from 'node:path';

export type OfficialProgramStorage = {
    put: (niveau: string, classe: string, buffer: Buffer) => Promise<string>;
    get: (storagePath: string) => Promise<Buffer>;
};

function safeSegment(value: string): string {
    const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return normalized.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'programme';
}

export function createOfficialProgramStorage(baseDir: string): OfficialProgramStorage {
    const root = path.resolve(baseDir, 'programmes-officiels');
    return {
        async put(niveau, classe, buffer) {
            const directory = path.join(root, safeSegment(niveau));
            await fs.mkdir(directory, { recursive: true });
            const storagePath = path.join(directory, `${safeSegment(classe)}.pdf`);
            await fs.writeFile(storagePath, buffer);
            return storagePath;
        },
        async get(storagePath) {
            const resolved = path.resolve(storagePath);
            if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
                throw new Error('Chemin du programme non autorise.');
            }
            return fs.readFile(resolved);
        },
    };
}
