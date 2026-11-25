import type { TeachMeDatabase } from '@/types/database.js';

const defaultClassDefinitions = [
  { id: 'cls-primaire-cp', nom: 'CP', niveau: 'Primaire' },
  { id: 'cls-primaire-ce1', nom: 'CE1', niveau: 'Primaire' },
  { id: 'cls-primaire-ce2', nom: 'CE2', niveau: 'Primaire' },
  { id: 'cls-primaire-cm1', nom: 'CM1', niveau: 'Primaire' },
  { id: 'cls-primaire-cm2', nom: 'CM2', niveau: 'Primaire' },
  { id: 'cls-college-6e', nom: '6e', niveau: 'Collège' },
  { id: 'cls-college-5e', nom: '5e', niveau: 'Collège' },
  { id: 'cls-college-4e', nom: '4e', niveau: 'Collège' },
  { id: 'cls-college-3e', nom: '3e', niveau: 'Collège' },
  { id: 'cls-lycee-seconde', nom: 'Seconde', niveau: 'Lycée' },
  { id: 'cls-lycee-premiere', nom: 'Première', niveau: 'Lycée' },
  { id: 'cls-lycee-terminale', nom: 'Terminale', niveau: 'Lycée' },
] as const;

const LEGACY_MEN_TO_CANONICAL_ID: Record<string, { id: string; nom: string; niveau: string }> = {
  'cls-men-11eme': { id: 'cls-primaire-cp', nom: 'CP', niveau: 'Primaire' },
  'cls-men-10eme': { id: 'cls-primaire-ce1', nom: 'CE1', niveau: 'Primaire' },
  'cls-men-9eme': { id: 'cls-primaire-ce2', nom: 'CE2', niveau: 'Primaire' },
  'cls-men-8eme': { id: 'cls-primaire-cm1', nom: 'CM1', niveau: 'Primaire' },
  'cls-men-7eme': { id: 'cls-primaire-cm2', nom: 'CM2', niveau: 'Primaire' },
  'cls-men-6eme': { id: 'cls-college-6e', nom: '6e', niveau: 'Collège' },
  'cls-men-5eme': { id: 'cls-college-5e', nom: '5e', niveau: 'Collège' },
  'cls-men-4eme': { id: 'cls-college-4e', nom: '4e', niveau: 'Collège' },
  'cls-men-3eme': { id: 'cls-college-3e', nom: '3e', niveau: 'Collège' },
};

export function ensureDefaultSchoolClasses(db: TeachMeDatabase): void {
  const normalize = (value: string) => value.trim().toLocaleLowerCase('fr');
  for (const definition of defaultClassDefinitions) {
    const alreadyExists = db.classes.some(
      (schoolClass) =>
        schoolClass.id === definition.id ||
        (normalize(schoolClass.nom) === normalize(definition.nom) &&
          normalize(schoolClass.niveau) === normalize(definition.niveau)),
    );
    if (!alreadyExists) {
      db.classes.push({ ...definition, createdAt: new Date().toISOString() });
    }
  }

  for (const program of db.officialPrograms) {
    const target = LEGACY_MEN_TO_CANONICAL_ID[program.classeId];
    if (!target) continue;
    const hasCanonicalProgram = db.officialPrograms.some(
      (candidate) => candidate.id !== program.id && candidate.classeId === target.id,
    );
    if (hasCanonicalProgram) continue;
    program.classeId = target.id;
    program.classeNom = target.nom;
    program.niveau = target.niveau;
    for (const chunk of db.officialProgramChunks) {
      if (chunk.programId !== program.id) continue;
      chunk.classeId = target.id;
      chunk.classeNom = target.nom;
      chunk.niveau = target.niveau;
    }
  }

  const referencedClassIds = new Set<string>([
    ...db.users.map((u) => u.classeId).filter((id): id is string => Boolean(id)),
    ...db.courses.map((c) => c.classeId),
    ...db.sessions.map((s) => s.classeId),
    ...db.classGroups.map((g) => g.classeId),
    ...db.assessments.map((a) => a.classeId),
    ...db.officialPrograms.map((p) => p.classeId),
  ]);

  db.classes = db.classes.filter(
    (schoolClass) =>
      !(schoolClass.id in LEGACY_MEN_TO_CANONICAL_ID) || referencedClassIds.has(schoolClass.id),
  );
}

