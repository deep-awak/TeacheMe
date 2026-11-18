export type CurriculumReference = {
  country: string;
  gradeBand: string;
  title: string;
  url: string;
};

const cycle2: CurriculumReference = {
  country: 'France',
  gradeBand: 'Cycle 2 · CP, CE1, CE2',
  title: 'Programmes et ressources du cycle 2',
  url: 'https://eduscol.education.gouv.fr/87/j-enseigne-au-cycle-2',
};

const cycle3: CurriculumReference = {
  country: 'France',
  gradeBand: 'Cycle 3 · CM1, CM2, 6e',
  title: 'Programmes et ressources du cycle 3',
  url: 'https://eduscol.education.gouv.fr/84/j-enseigne-au-cycle-3',
};

const cycle4: CurriculumReference = {
  country: 'France',
  gradeBand: 'Cycle 4 · 5e, 4e, 3e',
  title: 'Programmes et ressources du cycle 4',
  url: 'https://eduscol.education.gouv.fr/4362/enseigner-au-cycle-4',
};

const lycee: CurriculumReference[] = [
  {
    country: 'France',
    gradeBand: 'Lycée général et technologique',
    title: 'Programmes et ressources en français',
    url: 'https://eduscol.education.gouv.fr/1712/programmes-et-ressources-en-francais-voie-generale-et-technologique',
  },
  {
    country: 'France',
    gradeBand: 'Lycée général et technologique',
    title: 'Programmes et ressources en mathématiques',
    url: 'https://eduscol.education.gouv.fr/1723/programmes-et-ressources-en-mathematiques-voie-generale-et-technologique',
  },
];

export function curriculumReferencesForClass(className: string | null | undefined): CurriculumReference[] {
  switch (className?.trim().toLocaleLowerCase('fr')) {
    case 'cp':
    case 'ce1':
    case 'ce2':
      return [cycle2];
    case 'cm1':
    case 'cm2':
    case '6e':
      return [cycle3];
    case '5e':
    case '4e':
    case '3e':
      return [cycle4];
    case 'seconde':
    case 'première':
    case 'terminale':
      return lycee;
    default:
      return [];
  }
}
