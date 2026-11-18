import type { TeachMeDatabase, StoredUser } from './server/store/jsonStore.js';

function addPublication(db: TeachMeDatabase, publication: TeachMeDatabase['globalPublications'][number]): void {
  const existing = db.globalPublications.find((candidate) => candidate.id === publication.id);
  if (!existing) {
    db.globalPublications.push(publication);
    return;
  }
  existing.imageKey ??= publication.imageKey;
  existing.videoId ??= publication.videoId;
}

export function seedDemoContent(db: TeachMeDatabase, admin: StoredUser, schoolClasses: TeachMeDatabase['classes'], now: Date, nowIso: string): void {
for (const [index, schoolClass] of schoolClasses.entries()) {
  const sessionId = `demo-session-${schoolClass.id}`;
  if (!db.sessions.some((session) => session.id === sessionId)) {
    const sessionStart = new Date(now.getTime() + (index + 1) * 24 * 60 * 60 * 1000);
    sessionStart.setHours(15, 0, 0, 0);
    const sessionEnd = new Date(sessionStart.getTime() + 60 * 60 * 1000);
    db.sessions.push({
      id: sessionId,
      animateurId: admin.id,
      classeId: schoolClass.id,
      classeIds: [schoolClass.id],
      matiere: index % 2 === 0 ? 'Mathématiques' : 'Français',
      theme: `Session de démonstration · ${schoolClass.nom}`,
      dateHeure: sessionStart.toISOString(),
      dateFin: sessionEnd.toISOString(),
      dureeMinutes: 60,
      nbPlaces: 10,
      statut: 'OUVERTE',
      inscritsIds: [],
      selectionnesIds: [],
      createdAt: nowIso,
    });
  }

  addPublication(db, {
    id: `demo-publication-class-${schoolClass.id}`,
    authorId: admin.id,
    classeId: schoolClass.id,
    type: 'ANNONCE',
    titre: `Bienvenue dans l’espace ${schoolClass.nom}`,
    contenu: `Cette actualité est réservée à la classe ${schoolClass.nom}. Les leçons et exercices sont disponibles dans l’onglet Programme scolaire.`,
    createdAt: nowIso,
    quizResponses: [],
    likedByIds: [],
    comments: [],
  });
  addPublication(db, {
    id: `demo-publication-code-challenge-${schoolClass.id}`,
    authorId: admin.id,
    classeId: schoolClass.id,
    type: 'CONCOURS',
    titre: `Défi de logique · ${schoolClass.nom}`,
    contenu: 'Défi de démonstration sans exécution de code : une boucle additionne les entiers de 1 à 4 inclus. Quelle valeur obtient-on à la fin ?',
    createdAt: nowIso,
    quizOptions: ['6', '8', '10', '12'],
    quizCorrectIndex: 2,
    quizResponses: [],
    likedByIds: [],
    comments: [],
  });
}

addPublication(db, {
  id: 'demo-publication-announcement',
  authorId: admin.id,
  type: 'ANNONCE',
  titre: 'Bienvenue dans les actualités TeachMe',
  contenu: 'Cet espace rassemble les informations importantes destinées à tous les élèves. Vous pouvez aimer et commenter cette annonce.',
  createdAt: nowIso,
  imageKey: 'COLLABORATION',
  quizResponses: [],
  likedByIds: [],
  comments: [],
});
addPublication(db, {
  id: 'demo-publication-lesson',
  authorId: admin.id,
  type: 'LECON',
  titre: 'Méthode : décomposer un problème',
  contenu: '1. Lire l’énoncé et repérer les informations utiles.\n2. Écrire la question avec ses propres mots.\n3. Choisir une opération et expliquer son choix.\n4. Vérifier que la réponse correspond bien à la question.',
  createdAt: nowIso,
  imageKey: 'ORIENTATION',
  videoId: 'sCouWwl0wBw',
  quizResponses: [],
  likedByIds: [],
  comments: [],
});
addPublication(db, {
  id: 'demo-publication-quiz',
  authorId: admin.id,
  type: 'QUIZ',
  titre: 'Quiz de démonstration · calcul mental',
  contenu: 'Combien font 7 × 8 ? Choisissez une réponse pour découvrir le résultat et les réponses du groupe.',
  createdAt: nowIso,
  imageKey: 'COLLABORATION',
  quizOptions: ['54', '56', '64', '48'],
  quizCorrectIndex: 1,
  quizResponses: [],
  likedByIds: [],
  comments: [],
});
addPublication(db, {
  id: 'demo-publication-contest',
  authorId: admin.id,
  type: 'CONCOURS',
  titre: 'Concours de démonstration · calcul mental',
  contenu: 'Première bonne réponse : gagnez le badge de lauréat du concours.',
  createdAt: nowIso,
  imageKey: 'ORIENTATION',
  quizOptions: ['36', '42', '48', '54'],
  quizCorrectIndex: 2,
  quizResponses: [],
  likedByIds: [],
  comments: [],
});

const eventTitles = [
  'Salon étudiant en ligne',
  'Découverte des métiers du numérique',
  'Rencontre avec des bénévoles',
  'Atelier d’orientation scolaire',
  'Journée métiers et formations',
  'Échange avec des étudiants',
  'Découvrir les métiers de la santé',
  'Atelier de préparation aux examens',
  'Rencontre autour des métiers de l’artisanat',
  'Forum des formations professionnelles',
  'Visite découverte d’un établissement',
  'Questions-réponses sur les études supérieures',
];
for (const [index, titre] of eventTitles.entries()) {
  const publicationId = `demo-publication-event-${String(index + 1).padStart(2, '0')}`;
  const eventStartsAt = new Date(now.getTime() + (index + 3) * 24 * 60 * 60 * 1000);
  eventStartsAt.setHours(10, 0, 0, 0);
  addPublication(db, {
    id: publicationId,
    authorId: admin.id,
    type: 'EVENEMENT',
    titre,
    contenu: 'Un temps de découverte et d’échange pour poser vos questions, rencontrer des intervenants et explorer de nouvelles pistes d’orientation.',
    createdAt: nowIso,
    imageKey: index % 2 === 0 ? 'ORIENTATION' : 'COLLABORATION',
    eventStartsAt: eventStartsAt.toISOString(),
    eventFormat: index % 3 === 0 ? 'EN_LIGNE' : index % 3 === 1 ? 'PRESENTIEL' : 'HYBRIDE',
    eventLieu: index % 3 === 0 ? null : 'Lieu communiqué après inscription',
    quizResponses: [],
    likedByIds: [],
    comments: [],
  });
}
}
