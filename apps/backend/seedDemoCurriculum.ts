import { currentSchoolYear, type CourseResourceType } from '@teachme/shared';
import type { StoredUser, TeachMeDatabase } from './server/store/models.js';

const demoResources: Array<{
  typeRessource: CourseResourceType;
  titre: string;
  matiere: string;
  chapitre: string;
  description: string;
}> = [
  {
    typeRessource: 'LECON',
    titre: 'Exemple de leçon à compléter',
    matiere: 'Mathématiques',
    chapitre: 'Programme de démonstration',
    description: 'Contenu fictif pour présenter la bibliothèque. Remplacez-le par la leçon officielle de la classe.',
  },
  {
    typeRessource: 'EXERCICE',
    titre: 'Exemple d’exercice à compléter',
    matiere: 'Mathématiques',
    chapitre: 'Entraînement',
    description: 'Ressource fictive de démonstration. Ajoutez un document d’exercice validé par l’équipe pédagogique.',
  },
  {
    typeRessource: 'EXAMEN',
    titre: 'Exemple d’examen blanc à compléter',
    matiere: 'Mathématiques',
    chapitre: 'Évaluation',
    description: 'Exemple fictif, sans note. Remplacez-le par un sujet et un corrigé autorisés.',
  },
  {
    typeRessource: 'CONCOURS',
    titre: 'Exemple de défi de classe à compléter',
    matiere: 'Culture générale',
    chapitre: 'Défi entre groupes',
    description: 'Support fictif de démonstration partagé avec les groupes de cette classe.',
  },
];

export function seedDemoCurriculum(
  db: TeachMeDatabase,
  admin: StoredUser,
  now: Date,
): number {
  const schoolYear = currentSchoolYear(now);
  let created = 0;
  for (const schoolClass of db.classes) {
    for (const [index, resource] of demoResources.entries()) {
      const id = `demo-curriculum-${schoolClass.id}-${resource.typeRessource.toLowerCase()}`;
      if (db.courses.some((course) => course.id === id)) continue;
      db.courses.push({
        id,
        ...resource,
        classeId: schoolClass.id,
        classeNom: schoolClass.nom,
        anneeScolaire: schoolYear,
        auteurNom: admin.nomComplet,
        createdAt: new Date(now.getTime() + index).toISOString(),
        isPublic: false,
      });
      created += 1;
    }
  }
  return created;
}
