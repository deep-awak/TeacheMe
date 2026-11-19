import type { TeachMeDatabase } from '../types/database.js';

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
}

