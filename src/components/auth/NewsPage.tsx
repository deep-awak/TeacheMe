import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Mail } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui';
import type { PublicPage } from '@/types/navigation';
import { publicAsset } from '@/lib/publicAsset';

import newsStudyGroupImg from '@/assets/images/news_study_group_1796297732960.jpg';
import newsScienceWorkshopImg from '@/assets/images/news_science_workshop_1796297733862.jpg';
import newsMathContestImg from '@/assets/images/news_math_contest_1796297734324.jpg';
import newsLibraryReadingImg from '@/assets/images/news_library_reading_1796297732770.jpg';
import newsLiveMentoringImg from '@/assets/images/news_live_mentoring_1796297734144.jpg';
import newsStudentAwardsImg from '@/assets/images/news_student_awards_1796297733946.jpg';

type NewsArticle = {
  id: string;
  category: string;
  author: string;
  date: string;
  relativeTime?: string;
  title: string;
  excerpt: string;
  body: string[];
  image: string;
  imageAlt: string;
  actionLabel: string;
  targetPage: PublicPage;
};

const HERO_LEAD: NewsArticle = {
  id: 'saison-revisions-collaboratives',
  category: 'Plateforme',
  author: 'Par Équipe TeachMe',
  date: '3 décembre 2026',
  title: 'TeachMe lance sa nouvelle saison de révisions collaboratives du primaire au lycée.',
  excerpt:
    'Des groupes de travail par niveau, des cours vidéo en libre accès et des séances d’entraide hebdomadaires pour progresser ensemble.',
  body: [
    'La nouvelle version publique de TeachMe rassemble en un seul espace les cours accessibles sans compte, les fiches par classe et les sessions d’entraide en direct entre élèves et mentors.',
    'Chaque classe dispose désormais d’un parcours structuré pour préparer les devoirs et examens en équipe, partager ses résumés de cours et suivre sa progression semaine après semaine.',
  ],
  image: newsStudyGroupImg,
  imageAlt: 'Groupe d’élèves travaillant ensemble autour d’une table avec ordinateurs et cahiers',
  actionLabel: 'Explorer les cours publics',
  targetPage: 'catalog',
};

const HERO_SIDE: NewsArticle = {
  id: 'ateliers-sciences-pratiques',
  category: 'Activité scolaire',
  author: 'Par Mentors TeachMe',
  date: '1 décembre 2026',
  title: 'Ateliers pratiques de physique et chimie : les nouvelles fiches d’expériences sont en ligne.',
  excerpt:
    'Protocoles guidés, schémas illustrés et exercices corrigés pour mieux comprendre les notions scientifiques abordées en classe.',
  body: [
    'Pour accompagner les élèves au collège et au lycée, l’équipe pédagogique publie cette semaine une série d’activités expérimentales consacrées aux transformations chimiques, à la mécanique et à l’optique.',
    'Chaque fiche comprend les objectifs du chapitre, les étapes de manipulation expliquées simplement et une vidéo récapitulative consultable à tout moment.',
  ],
  image: newsScienceWorkshopImg,
  imageAlt: 'Élèves réalisant une expérience scientifique avec verrerie et cahiers de notes',
  actionLabel: 'Voir les cours de sciences',
  targetPage: 'catalog',
};

const STRIP_ARTICLES: NewsArticle[] = [
  {
    id: 'concours-mathematiques',
    category: 'Concours',
    author: 'Par TeachMe',
    date: '3 décembre 2026',
    title: 'Défi inter-classes de géométrie et résolution de problèmes en binôme.',
    excerpt:
      'Les élèves s’entraînent ensemble au tableau et en ligne sur des exercices progressifs de géométrie et d’algèbre.',
    body: [
      'Tout au long du mois, TeachMe propose des séries d’exercices collaboratifs en mathématiques afin d’encourager la recherche en équipe et l’explication entre pairs.',
      'Les participants peuvent comparer leurs méthodes de résolution et retrouver les corrigés commentés dans le catalogue public.',
    ],
    image: newsMathContestImg,
    imageAlt: 'Deux élèves souriants résolvant un exercice de géométrie au tableau',
    actionLabel: 'Découvrir les événements',
    targetPage: 'events',
  },
  {
    id: 'bibliotheque-partagee',
    category: 'Bibliothèque',
    author: 'Par TeachMe',
    date: '28 novembre 2026',
    title: 'Plus de 120 supports de révision classés par niveau et matière.',
    excerpt:
      'Fiches de synthèse, annales, lectures et ressources audio organisées dans une bibliothèque claire et rapide.',
    body: [
      'La bibliothèque TeachMe permet aux élèves inscrits de ranger leurs documents par dossiers thématiques et de retrouver instantanément leurs cours de mathématiques, français, langues ou sciences.',
      'La synchronisation optionnelle avec Google Drive personnel facilite également la sauvegarde et le partage contrôlé entre camarades de classe.',
    ],
    image: newsLibraryReadingImg,
    imageAlt: 'Élèves organisant des livres scolaires et tablettes dans une bibliothèque lumineuse',
    actionLabel: 'Parcourir le catalogue',
    targetPage: 'catalog',
  },
  {
    id: 'mentorat-en-direct',
    category: 'En direct',
    author: 'Par TeachMe',
    date: '21 novembre 2026',
    title: 'Séances vidéo hebdomadaires : révisez en direct avec des mentors bénévoles.',
    excerpt:
      'Un créneau interactif pour poser vos questions, revoir un point difficile et partager vos notes de cours.',
    body: [
      'Chaque semaine, des sessions en visio réunissent de petits groupes d’élèves autour d’un thème précis du programme scolaire.',
      'Les notes prises durant la séance restent accessibles après la rencontre pour permettre à chacun de réviser à son rythme.',
    ],
    image: newsLiveMentoringImg,
    imageAlt: 'Mentor guidant des élèves en visioconférence sur ordinateur portable et tablette',
    actionLabel: 'Voir le calendrier d’événements',
    targetPage: 'events',
  },
];

const TOP_STORIES: NewsArticle[] = [
  {
    id: 'top-google-auth',
    category: 'Plateforme',
    author: 'Par Équipe TeachMe',
    date: '2 décembre 2026',
    relativeTime: 'Il y a 1 jour',
    title: 'Inscription simplifiée avec Google et protection renforcée des données scolaires.',
    excerpt: 'Rejoignez votre classe en quelques secondes tout en gardant la maîtrise de votre profil.',
    body: [
      'TeachMe simplifie la création de compte grâce à la connexion Google sécurisée. Seuls le nom, l’adresse email et la classe sélectionnée sont utilisés pour personnaliser votre espace.',
      'Vous pouvez consulter à tout moment le détail de nos engagements dans la page Politique de confidentialité.',
    ],
    image: newsStudyGroupImg,
    imageAlt: 'Élèves travaillant sur ordinateur en bibliothèque',
    actionLabel: 'Lire la politique de confidentialité',
    targetPage: 'confidentialite',
  },
  {
    id: 'top-classements-ligues',
    category: 'Progression',
    author: 'Par Équipe TeachMe',
    date: '26 novembre 2026',
    relativeTime: 'Il y a 1 semaine',
    title: 'Nouveaux classements par classe pour valoriser la régularité des révisions.',
    excerpt: 'Suivez vos séries de jours actifs, leçons terminées et quiz validés avec votre classe.',
    body: [
      'Le système de progression récompense chaque leçon complétée et chaque participation aux quiz d’entraînement sans compétition excessive.',
      'L’objectif reste d’encourager l’entraide régulière tout au long du trimestre.',
    ],
    image: newsStudentAwardsImg,
    imageAlt: 'Élèves célébrant leurs résultats avec des certificats',
    actionLabel: 'Découvrir la plateforme',
    targetPage: 'home',
  },
  {
    id: 'top-programmes-trimestre',
    category: 'Programme',
    author: 'Par Équipe TeachMe',
    date: '18 novembre 2026',
    relativeTime: 'Il y a 2 semaines',
    title: 'Accès libre aux cours du trimestre pour préparer sereinement les évaluations.',
    excerpt: 'Tous les chapitres clés sont consultables gratuitement depuis la page des cours publics.',
    body: [
      'Du CP à la Terminale, les cours publics mis en ligne par TeachMe offrent des explications claires, des vidéos pédagogiques et des exercices d’application.',
      'Aucun compte n’est requis pour consulter les ressources ouvertes à tous.',
    ],
    image: newsMathContestImg,
    imageAlt: 'Élèves révisant les mathématiques au tableau',
    actionLabel: 'Ouvrir les cours publics',
    targetPage: 'catalog',
  },
];

const SPOTLIGHT_ARTICLES: NewsArticle[] = [
  {
    id: 'spotlight-certificats',
    category: 'Activité',
    author: 'Par TeachMe',
    date: '30 novembre 2026',
    title: 'Remise des certificats d’entraide aux élèves et mentors les plus impliqués.',
    excerpt: 'Coup de projecteur sur les binômes qui animent les révisions et partagent leurs fiches chaque semaine.',
    body: [
      'Cette fin de mois met à l’honneur les élèves et tuteurs qui ont aidé leurs camarades à surmonter des notions difficiles en sciences, langues et mathématiques.',
      'Vous souhaitez animer un atelier ou partager un cours ? Contactez directement l’équipe TeachMe.',
    ],
    image: newsStudentAwardsImg,
    imageAlt: 'Élèves souriants tenant des certificats de réussite scolaire',
    actionLabel: 'Voir les événements',
    targetPage: 'events',
  },
  {
    id: 'spotlight-orientation',
    category: 'Orientation',
    author: 'Par TeachMe',
    date: '22 novembre 2026',
    title: 'Atelier d’orientation : découvrir les parcours numériques et scientifiques.',
    excerpt: 'Des échanges concrets avec des étudiants et professionnels pour poser vos questions sur les études supérieures.',
    body: [
      'Les ateliers d’orientation TeachMe donnent la parole à des professionnels et étudiants venus partager leur quotidien, leurs études et leurs conseils pratiques.',
      'Proposez un thème de rencontre directement depuis la page Événements.',
    ],
    image: publicAsset('assets/images/online-collaboration.webp'),
    imageAlt: 'Participants échangeant autour d’un ordinateur pendant un atelier',
    actionLabel: 'Proposer un atelier',
    targetPage: 'events',
  },
  {
    id: 'spotlight-methodes',
    category: 'Méthode',
    author: 'Par TeachMe',
    date: '15 novembre 2026',
    title: 'Comment organiser ses révisions en 20 minutes par jour avec TeachMe.',
    excerpt: 'Des repères simples pour planifier ses chapitres, rédiger ses fiches et progresser sans stress.',
    body: [
      'Alterner lecture active, exercices courts et explication à un camarade améliore durablement la mémorisation.',
      'Retrouvez nos conseils et cours de méthodologie dans le catalogue public TeachMe.',
    ],
    image: publicAsset('assets/images/contact-online.webp'),
    imageAlt: 'Étudiant préparant ses révisions sur ordinateur portable',
    actionLabel: 'Explorer les cours',
    targetPage: 'catalog',
  },
];

const FEATURED_ITEMS: NewsArticle[] = [
  {
    id: 'featured-remise-prix',
    category: 'Activité scolaire',
    author: 'Par Équipe TeachMe',
    date: '3 décembre 2026',
    title: 'Retour en images sur la journée d’entraide et les défis collaboratifs TeachMe.',
    excerpt:
      'Plusieurs classes ont participé à nos ateliers pratiques de mathématiques, sciences et lecture partagée tout au long de la semaine.',
    body: [
      'Organisée autour de petits groupes de niveau, cette journée d’activités scolaires a permis aux élèves de présenter leurs projets, d’échanger leurs méthodes de révision et de recevoir leurs attestations de participation.',
      'De nouveaux défis inter-classes seront annoncés très prochainement dans la rubrique Événements.',
    ],
    image: newsStudentAwardsImg,
    imageAlt: 'Élèves célébrant leurs réussites après un concours scolaire',
    actionLabel: 'Découvrir les prochains événements',
    targetPage: 'events',
  },
  {
    id: 'featured-atelier-sciences',
    category: 'Dossier du mois',
    author: 'Par Équipe TeachMe',
    date: '25 novembre 2026',
    title: 'Apprendre les sciences par l’expérimentation et le travail en équipe.',
    excerpt:
      'Comment les séances pratiques encadrées renforcent la compréhension durable des notions vues en cours.',
    body: [
      'Observer, formuler une hypothèse et vérifier ses mesures à plusieurs transforme un chapitre théorique en expérience mémorable.',
      'Retrouvez les supports de chimie, physique et SVT dans notre catalogue de cours ouverts.',
    ],
    image: newsScienceWorkshopImg,
    imageAlt: 'Élèves en travaux pratiques au laboratoire scolaire',
    actionLabel: 'Accéder aux cours publics',
    targetPage: 'catalog',
  },
];

function SectionRibbon({ label }: { label: string }) {
  return (
    <div className="mb-5">
      <div className="relative inline-block bg-[#1E2430] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-white">
        {label}
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-3 h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-[#1E2430]"
        />
      </div>
    </div>
  );
}

export function NewsPage({
  onNavigatePage,
  onNavigateSection,
}: {
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
}) {
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const activeFeatured = FEATURED_ITEMS[featuredIndex] ?? FEATURED_ITEMS[0];

  return (
    <main className="min-h-[75vh] bg-white text-[#1E2430]">
      {/* Masthead strip */}
      <div className="border-b border-border bg-[#FAF9F7] px-5 py-6 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Button
              type="button"
              variant="link"
              onClick={() => onNavigatePage('home')}
              className="h-auto px-0 text-sm font-semibold text-[#A82E0E]"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour à l’accueil
            </Button>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1E2430] sm:text-4xl">
              Actualités & activités TeachMe
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#525C6E]">
              Nouvelles de la plateforme, activités scolaires, concours et temps forts pédagogiques.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button type="button" size="sm" onClick={() => onNavigatePage('catalog')} className="rounded-md">
              <BookOpen className="h-4 w-4" />
              Cours publics
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => onNavigatePage('events')} className="rounded-md">
              <CalendarDays className="h-4 w-4" />
              Événements
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        {/* ROW 1: Asymmetric 2-column Hero Feature Grid */}
        <section aria-label="À la une" className="grid grid-cols-1 gap-4 lg:grid-cols-[1.65fr_1fr]">
          {[HERO_LEAD, HERO_SIDE].map((article, idx) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedArticle(article)}
              className="group relative flex min-h-[320px] w-full flex-col justify-end overflow-hidden bg-[#1E2430] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-[380px]"
            >
              <img
                src={article.image}
                alt={article.imageAlt}
                width={idx === 0 ? 1000 : 750}
                height={idx === 0 ? 563 : 1000}
                decoding="sync"
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
              />
              <div className="relative z-10 p-5 sm:p-7">
                <span className="inline-block bg-[#C43914] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {article.category}
                </span>
                <h2
                  className={`mt-2 max-w-[92%] font-display font-bold leading-[1.25] text-white ${
                    idx === 0 ? 'text-xl sm:text-2xl lg:text-[26px]' : 'text-lg sm:text-xl'
                  }`}
                >
                  <span className="bg-[#1E2430]/95 box-decoration-clone px-2.5 py-1">
                    {article.title}
                  </span>
                </h2>
                <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-wider text-white/85">
                  {article.author} <span aria-hidden="true">·</span> {article.date}
                </p>
              </div>
            </button>
          ))}
        </section>

        {/* ROW 2: 3-Column Horizontal Editorial Story Strip */}
        <section aria-label="Activités et nouveautés" className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STRIP_ARTICLES.map((article) => (
            <article key={article.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setSelectedArticle(article)}
                className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F1ED]">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 bg-[#C43914] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {article.category}
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-lg font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914]">
                  {article.title}
                </h3>
                <div className="mt-auto flex items-center justify-between border-b border-border/70 pt-3 pb-3 text-[11px] font-semibold uppercase tracking-wider text-[#525C6E]">
                  <span>{article.author}</span>
                  <span>{article.date}</span>
                </div>
              </button>
            </article>
          ))}
        </section>

        {/* ROW 3: 3-Column Lower Magazine Grid (Top Stories / Spotlight / Featured) */}
        <section
          aria-label="Sélection éditoriale TeachMe"
          className="mt-10 grid grid-cols-1 gap-8 border-t border-border pt-9 lg:grid-cols-3"
        >
          {/* Column 1: À LA UNE (Ranked Numbered List) */}
          <div>
            <SectionRibbon label="À la une" />
            <ol className="divide-y divide-border/70">
              {TOP_STORIES.map((story, idx) => (
                <li key={story.id} className="py-4 first:pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(story)}
                    className="group flex w-full items-start gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="font-display text-3xl font-bold leading-none text-[#788296]/70 tabular-nums transition-colors group-hover:text-[#C43914]">
                      {idx + 1}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#788296]">
                        {story.relativeTime ?? story.date}
                      </span>
                      <span className="mt-1 block font-display text-sm font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914]">
                        {story.title}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* Column 2: ZOOM SUR (Thumbnails + Headline Stack) */}
          <div>
            <SectionRibbon label="Zoom sur" />
            <div className="divide-y divide-border/70">
              {SPOTLIGHT_ARTICLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedArticle(item)}
                  className="group flex w-full items-start gap-4 py-4 text-left first:pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden bg-[#F3F1ED]">
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      width={192}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-1 left-1 bg-[#C43914] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                      {item.category}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#788296]">
                      {item.author} · {item.date}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914]">
                      {item.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: EN VEDETTE (Dark Featured Card with Image + Read More) */}
          <div>
            <SectionRibbon label="En vedette" />
            <div className="overflow-hidden bg-[#1E2430] text-white shadow-sm">
              <button
                type="button"
                onClick={() => setSelectedArticle(activeFeatured)}
                className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141820]">
                  <img
                    src={activeFeatured.image}
                    alt={activeFeatured.imageAlt}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <h3 className="font-display text-lg font-bold leading-snug text-white">
                    {activeFeatured.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-white/75">
                    {activeFeatured.excerpt}
                  </p>
                </div>
              </button>
              <div className="flex items-center justify-between border-t border-white/10 px-6 py-4">
                <div className="flex items-center gap-2" role="tablist" aria-label="Changer l’article en vedette">
                  {FEATURED_ITEMS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === featuredIndex}
                      aria-label={`Article en vedette ${idx + 1}`}
                      onClick={() => setFeaturedIndex(idx)}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        idx === featuredIndex ? 'bg-[#C43914]' : 'bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(activeFeatured)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E0532E] transition hover:text-white"
                >
                  Lire la suite
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom editorial contact strip */}
        <section className="mt-12 flex flex-col gap-4 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-bold text-[#1E2430]">
              Partager une activité scolaire ou une actualité sur TeachMe
            </p>
            <p className="mt-1 text-sm text-[#525C6E]">
              Envoyez vos informations ou propositions d’ateliers directement à l’équipe du projet.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="mailto:razafimanantsoaamarah@gmail.com?subject=Actualit%C3%A9%20ou%20activit%C3%A9%20TeachMe"
              className="inline-flex items-center gap-2 rounded-md bg-[#C43914] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E]"
            >
              <Mail className="h-4 w-4" />
              razafimanantsoaamarah@gmail.com
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => onNavigateSection('classes')}
              className="rounded-md"
            >
              Voir les classes
            </Button>
          </div>
        </section>
      </div>

      {/* Full Article Reader Dialog */}
      <Dialog open={Boolean(selectedArticle)} onOpenChange={(open) => { if (!open) setSelectedArticle(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl p-0 sm:max-w-2xl">
          {selectedArticle && (
            <>
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1E2430]">
                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.imageAlt}
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-4 left-6 bg-[#C43914] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  {selectedArticle.category}
                </span>
              </div>
              <div className="p-6 sm:p-8">
                <DialogHeader>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#788296]">
                    {selectedArticle.author} · {selectedArticle.date}
                  </p>
                  <DialogTitle className="mt-2 font-display text-2xl font-bold leading-snug text-[#1E2430]">
                    {selectedArticle.title}
                  </DialogTitle>
                </DialogHeader>
                <p className="mt-4 text-base font-medium leading-relaxed text-[#1E2430]">
                  {selectedArticle.excerpt}
                </p>
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#525C6E]">
                  {selectedArticle.body.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <Button
                    type="button"
                    onClick={() => {
                      const target = selectedArticle.targetPage;
                      setSelectedArticle(null);
                      onNavigatePage(target);
                    }}
                    className="rounded-md"
                  >
                    {selectedArticle.actionLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setSelectedArticle(null)}>
                    Fermer
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
