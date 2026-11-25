export type OfficialProgramStatus = 'EN_ATTENTE' | 'TELECHARGE' | 'INDEXE';

export type OfficialProgram = {
    id: string;
    classeId: string;
    classeNom: string;
    niveau: string;
    sourceUrl: string | null;
    storagePath: string;
    downloadName: string;
    updatedAt: string;
    status: OfficialProgramStatus;
    extractedTextLength: number;
    chunkCount: number;
    error: string | null;
};

export type OfficialProgramChunk = {
    id: string;
    programId: string;
    classeId: string;
    classeNom: string;
    niveau: string;
    matiere: string | null;
    content: string;
};
