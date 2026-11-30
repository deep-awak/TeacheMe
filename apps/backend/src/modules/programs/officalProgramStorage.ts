import fs from 'node:fs/promises';
import path from 'node:path';
import type { DriveWorkspaceStorage, PublicMediaStorage } from '@/types/storage.js';

export type OfficialProgramStorage = {
    put: (niveau: string, classe: string, buffer: Buffer) => Promise<string>;
    get: (storagePath: string) => Promise<Buffer>;
};

function safeSegment(value: string): string {
    const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return normalized.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'programme';
}

export function createOfficialProgramStorage(
    baseDir: string,
    driveStorage?: DriveWorkspaceStorage,
    driveRootParentId?: string,
    publicMediaStorage?: PublicMediaStorage | null,
): OfficialProgramStorage {
    const root = path.resolve(baseDir, 'programmes-officiels');
    let officialRootFolder: Promise<string> | null = null;
    let driveUploadUnavailable = false;
    const ensureDrivePath = async (niveau: string) => {
        if (!driveStorage || !driveRootParentId || driveUploadUnavailable) return null;
        officialRootFolder ??= driveStorage.findOrCreateFolder('programmes-officiels', driveRootParentId);
        const rootFolderId = await officialRootFolder;
        return driveStorage.findOrCreateFolder(safeSegment(niveau), rootFolderId);
    };
    return {
        async put(niveau, classe, buffer) {
            if (driveStorage && driveRootParentId && !driveUploadUnavailable) {
                try {
                    const driveFolderId = await ensureDrivePath(niveau);
                    if (driveFolderId) {
                        const uploaded = await driveStorage.uploadFileStream({
                            buffer,
                            fileName: `${safeSegment(classe)}.pdf`,
                            mimeType: 'application/pdf',
                            parentDriveFolderId: driveFolderId,
                            extension: '.pdf',
                        });
                        return `gdrive:${uploaded.driveFileId}`;
                    }
                } catch {
                    // Service accounts may lack Drive storage quota; keep official PDFs available via GitHub/local fallback.
                    driveUploadUnavailable = true;
                }
            }
            if (publicMediaStorage) {
                try {
                    const uploaded = await publicMediaStorage.put(buffer, 'pdf', '.pdf');
                    if (/^https?:\/\//i.test(uploaded.url)) {
                        return `github:${uploaded.url}`;
                    }
                } catch {
                    // Keep the PDF available in local development if the public asset repository is unavailable.
                }
            }
            const directory = path.join(root, safeSegment(niveau));
            await fs.mkdir(directory, { recursive: true });
            const storagePath = path.join(directory, `${safeSegment(classe)}.pdf`);
            await fs.writeFile(storagePath, buffer);
            return storagePath;
        },
        async get(storagePath) {
            if (storagePath.startsWith('github:')) {
                const remoteUrl = storagePath.slice('github:'.length);
                if (!/^https?:\/\//i.test(remoteUrl)) {
                    throw new Error('URL distante du programme non résolvable localement.');
                }
                const response = await fetch(remoteUrl, { signal: AbortSignal.timeout(30_000) });
                if (!response.ok) throw new Error(`Le PDF public est indisponible (HTTP ${response.status}).`);
                const buffer = Buffer.from(await response.arrayBuffer());
                if (!buffer.subarray(0, 4).equals(Buffer.from('%PDF'))) throw new Error('Le fichier distant n’est pas un PDF valide.');
                return buffer;
            }
            if (storagePath.startsWith('gdrive:') && driveStorage) {
                const { stream } = await driveStorage.getFileStream({ driveFileId: storagePath.slice('gdrive:'.length) });
                const chunks: Buffer[] = [];
                for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
                return Buffer.concat(chunks);
            }
            const resolved = path.resolve(storagePath);
            if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
                throw new Error('Chemin du programme non autorise.');
            }
            return fs.readFile(resolved);
        },
    };
}
