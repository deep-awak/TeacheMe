export type OfficialProgramStatus = 'EN_ATTENTE' | 'TELECHARGE' | 'INDEXE';
export type OfficialProgramPublicationStatus = 'NON_ANALYSE' | 'BROUILLON' | 'VALIDEE' | 'PUBLIEE';

export type OfficialProgramQuiz = {
    question: string;
    options: string[];
    correctIndex: number;
};

export type OfficialProgramSection = {
    id: string;
    matiere: string;
    chapitre: string;
    objectifs: string[];
    resume: string;
    illustration: 'fractions' | 'equations' | 'mouvement';
    pretest?: OfficialProgramQuiz[];
    quiz: OfficialProgramQuiz[];
    youtubeSearchUrl: string;
    videoId?: string;
    videoTitle?: string;
    videoCredit?: string;
    videoDuration?: string;
};

export type OfficialProgramPlan = {
    title: string;
    trimestre: string;
    sections: OfficialProgramSection[];
};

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
    publicationStatus: OfficialProgramPublicationStatus;
    plan: OfficialProgramPlan | null;
    publishedAt: string | null;
};

export type LearningChapterProgress = {
    chapterId: string;
    status: 'VERROUILLE' | 'DISPONIBLE' | 'TERMINE';
    pretestPassed: boolean;
    quizPassed: boolean;
    quizScore: number;
    xpEarned: number;
    notes: string;
    completedAt: string | null;
};

export type LearningProgress = {
    programId: string;
    chapters: LearningChapterProgress[];
    xp: number;
    league: 'BRONZE' | 'ARGENT' | 'OR' | 'PLATINE';
    weeklyXp: number;
};

export type LearningLeaderboardEntry = {
    userId: string;
    nomComplet: string;
    identifiant: string;
    xp: number;
    weeklyXp: number;
    league: 'BRONZE' | 'ARGENT' | 'OR' | 'PLATINE';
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
