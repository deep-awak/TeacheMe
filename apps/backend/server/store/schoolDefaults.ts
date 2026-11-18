import type { CourseIllustration } from '@teachme/shared';
import type { TeachMeDatabase } from './models.js';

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

export function ensureDefaultPublicCourses(db: TeachMeDatabase): void {
  const defaultCourses: Array<{
    id: string;
    titre: string;
    matiere: string;
    classeId: string;
    classeNom: string;
    description: string;
    videoId: string;
    videoCredit: string;
    illustration: CourseIllustration;
  }> = [
    {
      id: 'course-public-fractions-cm2',
      titre: 'Fractions simples et nombres décimaux',
      matiere: 'Mathématiques',
      classeId: 'cls-primaire-cm2',
      classeNom: 'CM2',
      description: 'Découvre comment lire, représenter et comparer des fractions, puis fais le lien avec les nombres décimaux.',
      videoId: 'sCouWwl0wBw',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'fractions',
    },
    {
      id: 'course-public-equations-3e',
      titre: 'Les équations du premier degré',
      matiere: 'Mathématiques',
      classeId: 'cls-college-3e',
      classeNom: '3e',
      description: 'Apprends à résoudre une équation simple et à vérifier si une valeur est bien une solution.',
      videoId: 'XjljdgMLlRU',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'equations',
    },
    {
      id: 'course-public-projectile-seconde',
      titre: 'Le mouvement d’un projectile',
      matiere: 'Physique',
      classeId: 'cls-lycee-seconde',
      classeNom: 'Seconde',
      description: 'Observe le mouvement d’un projectile et comprends le rôle de sa vitesse initiale horizontale.',
      videoId: 'LxNL71rsZjY',
      videoCredit: 'Khan Academy Francophone',
      illustration: 'mouvement',
    },
  ];

  const now = new Date().toISOString();
  for (const course of defaultCourses) {
    const existing = db.courses.find((candidate) => candidate.id === course.id);
    if (existing) {
      existing.videoId ??= course.videoId;
      existing.videoCredit ??= course.videoCredit;
      existing.illustration ??= course.illustration;
      continue;
    }
    db.courses.push({
      ...course,
      auteurNom: 'Khan Academy Francophone',
      createdAt: now,
      isPublic: true,
    });
  }
}

