import crypto from 'node:crypto';
import { PDFParse } from 'pdf-parse';
import type { OfficialProgram, OfficialProgramPlan, OfficialProgramSection, OfficialProgramQuiz } from '@teachme/shared';

const SUBJECT_HEADER = /^([A-ZÀ-Ü][A-ZÀ-Ü ’'/-]{2,60})\s+(?:DUREE|DURATION|FAHARETAN)/i;
const SUBJECT_ALIASES: Array<[RegExp, string]> = [
    [/^MALAGASY$/i, 'Malagasy'],
    [/^FRANÇAIS$/i, 'Français'],
    [/^ANGLAIS$/i, 'Anglais'],
    [/^MATHEMATIQUES$/i, 'Mathématiques'],
    [/^SCIENCES PHYSIQUES$/i, 'Sciences physiques'],
    [/^SCIENCES DE LA VIE ET DE LA TERRE$/i, 'Sciences de la vie et de la Terre'],
    [/^EDUCATION PHYSIQUE ET SPORTIVE$/i, 'Éducation physique et sportive'],
    [/^EDUCATION CIVIQUE$/i, 'Éducation civique'],
    [/^GEOGRAPHIE$/i, 'Géographie'],
    [/^HISTOIRE$/i, 'Histoire'],
    [/^PHILOSOPHIE$/i, 'Philosophie'],
    [/^FFMOM$/i, 'FFMOM'],
    [/^TSIANJERY$/i, 'Tsianjery'],
    [/^SARY$/i, 'Sary'],
    [/^KAJY$/i, 'Kajy'],
    [/^FANABEAZANA NY HETSIKA AMAN-TSAPA$/i, 'Fanabeazana ny hetsika aman-tsapa'],
];
const NON_TOPIC = /^(?:TONDRO AO|AMIN.NY|FANDAHARAM|PIANARANA|PROGRAMME|SCOLAIRE|RATTRAPAGE|FANONERANA|REMEDIATION|REVISION|FAMERENANA|CATCH UP|NUMBER OF|PERIOD|DURATION|DUREE|OBJECTIF|OBJECTIFS|SPECIFIC OBJECTIVES|TANJONA|SEHO|ISAN.NY|FAHARETAN|MINISTERE|DIRECTION|DANS LE|LE PROGRAMM|TOMBANA|EVALUATION|FANITSIANA|VACANCES|FIALANTSASATRA|ROAVOLANA|PREMIER|PREMIERE|SECOND|SECONDE|TROISIEME|QUATRIEME|CINQUIEME|FIZAHAN-TAKILA|WEEK|SEMAINE|NOMBRE DE|REFERENCE|BIMESTRE|PERIODE|PERIOD|LECON|CHAPITRE)/i;
const BULLET = /[●•▪]\s*([^●•▪]{25,260})/g;

function cleanLine(value: string): string {
    return value.replace(/^[\s●•▪\-]+/, '').replace(/\s+/g, ' ').trim();
}

function canonicalSubject(value: string): string {
    return SUBJECT_ALIASES.find(([pattern]) => pattern.test(value))?.[1]
        ?? value.toLocaleLowerCase('fr').replace(/^./u, (first) => first.toLocaleUpperCase('fr'));
}

function isTopic(value: string, subject: string): boolean {
    const line = cleanLine(value);
    if (line.length < 6 || line.length > 100 || NON_TOPIC.test(line)) return false;
    if (!/[A-ZÀ-Ü]{3}/.test(line) || line !== line.toLocaleUpperCase('fr')) return false;
    if (line.toLocaleLowerCase('fr') === subject.toLocaleLowerCase('fr')) return false;
    if (/^\d+[./ -]/.test(line) || /\b(?:19|20)\d{2}\b/.test(line)) return false;
    return true;
}

function extractBulletObjectives(text: string): string[] {
    const objectives: string[] = [];
    for (const match of text.matchAll(BULLET)) {
        const objective = cleanLine(match[1] ?? '').replace(/[.;]+$/, '');
        if (
            objective.length >= 30 &&
            !NON_TOPIC.test(objective) &&
            !/\b(?:seho|sessions? per week|number of sessions|isan-kerinandro|\d+\s*(?:minitra|ora|heures?))\b/i.test(objective) &&
            !/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/.test(objective)
        ) objectives.push(objective);
    }
    return [...new Set(objectives)].slice(0, 40);
}

function makeQuiz(subject: string, title: string, objective: string, distractors: string[]): OfficialProgramQuiz {
    const alternatives = distractors.filter((candidate) => candidate !== objective).slice(0, 2);
    const options = [objective, ...alternatives];
    while (options.length < 3) options.push(`Réviser les notions officielles de ${subject} avant de répondre.`);
    const correctIndex = 0;
    return {
        question: `Selon le programme officiel, quel objectif correspond à « ${title} » ?`,
        options,
        correctIndex,
    };
}

export async function analyzeOfficialProgramPdf(buffer: Buffer, program: OfficialProgram): Promise<OfficialProgramPlan> {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
        const document = await parser.getText({});
        const subjectPages = new Map<string, string[]>();
        let currentSubject = '';

        for (const page of document.pages) {
            const lines = page.text.split(/\n/).map(cleanLine).filter(Boolean);
            for (let index = 0; index < lines.length; index += 1) {
                const header = `${lines[index]} ${lines[index + 1] ?? ''}`.replace(/\s+/g, ' ');
                const match = header.match(SUBJECT_HEADER);
                if (match) {
                    currentSubject = canonicalSubject(match[1]!.trim());
                    if (!subjectPages.has(currentSubject)) subjectPages.set(currentSubject, []);
                }
            }
            if (currentSubject) subjectPages.get(currentSubject)!.push(page.text);
        }

        const allObjectives = [...subjectPages.values()].flatMap((pages) => extractBulletObjectives(pages.join('\n')));
        const sections: OfficialProgramSection[] = [];
        for (const [matiere, pages] of subjectPages) {
            const subjectObjectives = extractBulletObjectives(pages.join('\n'));
            const topics = new Map<string, string>();
            for (const pageText of pages) {
                for (const rawLine of pageText.split(/\n/)) {
                    const line = cleanLine(rawLine);
                    if (isTopic(line, matiere)) topics.set(line, pageText);
                }
            }

            const topicEntries = [...topics.entries()].filter(([title]) =>
                !title.toLocaleLowerCase('fr').includes(matiere.toLocaleLowerCase('fr')),
            );
            const selectedTopics = topicEntries.slice(0, 35);
            if (selectedTopics.length === 0) selectedTopics.push([`Progression annuelle — ${matiere}`, pages.slice(0, 2).join('\n')]);

            for (const [title, pageText] of selectedTopics) {
                const titlePosition = pageText.toLocaleUpperCase('fr').indexOf(title.toLocaleUpperCase('fr'));
                const nearbyText = titlePosition >= 0
                    ? pageText.slice(Math.max(0, titlePosition - 700), Math.min(pageText.length, titlePosition + 900))
                    : pageText.slice(0, 900);
                const nearbyObjectives = extractBulletObjectives(nearbyText);
                const objectives = (nearbyObjectives.length ? nearbyObjectives : subjectObjectives).slice(0, 3);
                const content = nearbyText.replace(/\s+/g, ' ').trim();
                const summary = content.length > 700 ? `${content.slice(0, 697).trim()}...` : content;
                const safeObjectives = objectives.length
                    ? objectives
                    : [`Repérer les notions et compétences prévues dans la partie « ${title} » du programme officiel.`];
                const correctObjective = safeObjectives[0]!;
                const illustration = /MATH|KAJY|ALGEBRE|GEOMETRIE/i.test(matiere)
                    ? 'equations'
                    : /PHYSIQUE|MOUVEMENT|SCIENCES/i.test(matiere) ? 'mouvement' : 'fractions';
                const chapter = title.toLocaleLowerCase('fr').replace(/^./u, (first) => first.toLocaleUpperCase('fr'));
                sections.push({
                    id: `section-${crypto.randomUUID().slice(0, 10)}`,
                    matiere,
                    chapitre: chapter,
                    objectifs: safeObjectives,
                    resume: summary || `Extrait du programme officiel MEN pour ${matiere}.`,
                    illustration,
                    pretest: [{
                        ...makeQuiz(matiere, chapter, correctObjective, allObjectives),
                        question: `Pré-test : quel objectif officiel se rapporte à « ${chapter} » ?`,
                    }],
                    quiz: [{
                        ...makeQuiz(matiere, chapter, correctObjective, subjectObjectives.length > 1 ? subjectObjectives : allObjectives),
                        question: `Après l’étude, quel objectif officiel se rapporte à « ${chapter} » ?`,
                    }],
                    youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${matiere} ${chapter} cours Madagascar ${program.classeNom}`)}`,
                });
            }
        }

        if (sections.length === 0) throw new Error('Aucun en-tête de matière détecté dans le PDF; le brouillon n’a pas été modifié.');
        return {
            title: `Programme interactif — ${program.classeNom}`,
            trimestre: 'Répartition annuelle officielle 2021–2022',
            sections,
        };
    } finally {
        await parser.destroy();
    }
}
