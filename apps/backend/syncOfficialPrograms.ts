import dotenv from 'dotenv';
import { compose } from '@/compose.js';

dotenv.config({ quiet: true });

const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');

async function main(): Promise<void> {
    const app = await compose(process.env);
    try {
        const database = await app.store.read();
        const admin = database.users.find((user) => user.role === 'SUPERADMIN');
        if (!admin) throw new Error('Aucun superadmin dans l’état métier TeachMe.');

        await app.store.update((db) => {
            const failedPlaceholderIds = new Set(
                db.officialPrograms
                    .filter((program) => program.classeId.startsWith('class-official-'))
                    .map((program) => program.id),
            );
            db.officialPrograms = db.officialPrograms.filter((program) => !failedPlaceholderIds.has(program.id));
            db.officialProgramChunks = db.officialProgramChunks.filter((chunk) => !failedPlaceholderIds.has(chunk.programId));
        });

        await app.store.update((db) => {
            for (const program of db.officialPrograms) {
                const schoolClass = db.classes.find((candidate) => normalize(candidate.nom) === normalize(program.classeNom));
                if (!schoolClass) continue;
                program.classeId = schoolClass.id;
                program.niveau = schoolClass.niveau;
                for (const chunk of db.officialProgramChunks) {
                    if (chunk.programId !== program.id) continue;
                    chunk.classeId = schoolClass.id;
                    chunk.classeNom = program.classeNom;
                    chunk.niveau = schoolClass.niveau;
                }
            }
        });

        const refreshedDatabase = await app.store.read();
        const indexedPrograms = refreshedDatabase.officialPrograms.filter((program) => program.status === 'INDEXE' && program.storagePath);
        const forceSync = process.argv.includes('--sync');
        const imported = indexedPrograms.length >= 20 && !forceSync
            ? indexedPrograms
            : await app.service.synchronizeOfficialPrograms(admin.id);
        const drafts = [];
        for (const program of imported) {
            if (program.status !== 'INDEXE') continue;
            try {
                drafts.push(await app.service.analyzeOfficialProgram(admin.id, program.id));
            } catch (error) {
                process.stderr.write(`Analyse ignorée pour ${program.classeNom}: ${error instanceof Error ? error.message : 'erreur inconnue'}\n`);
            }
        }

        const summary = {
            detected: imported.length,
            downloadedAndIndexed: imported.filter((program) => program.status === 'INDEXE').length,
            failed: imported.filter((program) => program.status !== 'INDEXE').map((program) => ({
                classe: program.classeNom,
                error: program.error,
            })),
            draftPrograms: drafts.length,
            storage: imported.some((program) => program.storagePath.startsWith('gdrive:'))
                ? 'Google Drive'
                : imported.some((program) => program.storagePath.startsWith('github:'))
                    ? 'GitHub'
                    : 'local',
            publication: 'Aucun programme publié; validation admin requise.',
        };
        process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
    } finally {
        await app.store.close();
    }
}

main().catch((error: unknown) => {
    process.stderr.write(`Synchronisation impossible: ${error instanceof Error ? error.message : 'erreur inconnue'}\n`);
    process.exitCode = 1;
});