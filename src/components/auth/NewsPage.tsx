import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Mail } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui';
import type { PublicPage } from '@/types/navigation';
import { publicAsset } from '@/lib/publicAsset';

const storysetHeroImg = publicAsset('assets/images/storyset/storyset_hero_learning_1796713492241.webp');
const storysetCollabImg = publicAsset('assets/images/storyset/storyset_online_collab_1796713492681.webp');
const storysetContactImg = publicAsset('assets/images/storyset/storyset_contact_mentor_1796713494007.webp');
const storysetScienceImg = publicAsset('assets/images/storyset/storyset_news_science_1796713494245.webp');
const storysetMathImg = publicAsset('assets/images/storyset/storyset_news_math_1796713494161.webp');
const storysetAwardsImg = publicAsset('assets/images/storyset/storyset_news_awards_1796713495397.webp');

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
  image: storysetHeroImg,
  imageAlt: 'Illustration d’élèves travaillant ensemble autour d’un ordinateur et de livres',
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
  image: storysetScienceImg,
  imageAlt: 'Illustration d’élèves réalisant une expérience scientifique avec verrerie et microscope',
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
    image: storysetMathImg,
    imageAlt: 'Illustration de deux élèves résolvant un exercice de géométrie au tableau',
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
    image: publicAsset('assets/images/steps/step-2-explore.webp'),
    imageAlt: 'Illustration d’élèves classant des livres, dossiers et documents pédagogiques',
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
    image: storysetCollabImg,
    imageAlt: 'Illustration d’une mentore guidant des élèves lors d’une session collaborative en ligne',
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
    image: publicAsset('assets/images/steps/step-1-join.webp'),
    imageAlt: 'Illustration de nouveaux élèves accueillis dans la communauté TeachMe',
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
    image: storysetAwardsImg,
    imageAlt: 'Illustration d’élèves célébrant leurs résultats avec un trophée et des diplômes',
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
    image: storysetMathImg,
    imageAlt: 'Illustration d’élèves révisant les mathématiques au tableau',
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
    image: storysetAwardsImg,
    imageAlt: 'Illustration d’élèves célébrant la remise des certificats de réussite',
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
    image: publicAsset('assets/images/courses/course-languages.webp'),
    imageAlt: 'Illustration d’élèves explorant des livres et un globe terrestre ensemble',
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
    image: storysetContactImg,
    imageAlt: 'Illustration d’une étudiante préparant ses révisions avec sa mentore',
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
    image: storysetAwardsImg,
    imageAlt: 'Illustration d’élèves célébrant leurs réussites après un concours scolaire',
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
    image: storysetScienceImg,
    imageAlt: 'Illustration d’élèves en travaux pratiques au laboratoire scolaire',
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
        <section aria-label="À la une" className="grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr]">
          {[HERO_LEAD, HERO_SIDE].map((article, idx) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedArticle(article)}
              className="group flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#F3CFC4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-border/50 bg-[#FAF9F7]">
                <img
                  src={article.image}
                  alt={article.imageAlt}
                  width={1200}
                  height={idx === 0 ? 675 : 900}
                  decoding="sync"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C43914]">
                    {article.category}
                  </span>
                  <h2
                    className={`mt-2 font-display font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914] ${
                      idx === 0 ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                    }`}
                  >
                    {article.title}
                  </h2>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#64748B]">
                  {article.author} <span aria-hidden="true">·</span> {article.date}
                </p>
              </div>
            </button>
          ))}
        </section>

        {/* ROW 2: 3-Column Horizontal Editorial Story Strip */}
        <section aria-label="Activités et nouveautés" className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STRIP_ARTICLES.map((article) => (
            <article key={article.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setSelectedArticle(article)}
                className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-border bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#F3CFC4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="aspect-[16/10] w-full overflow-hidden border-b border-border/50 bg-[#FAF9F7]">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#C43914]">
                    {article.category}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914]">
                    {article.title}
                  </h3>
                  <div className="mt-auto flex items-center justify-between pt-4 text-xs font-medium text-[#525C6E]">
                    <span>{article.author}</span>
                    <span>{article.date}</span>
                  </div>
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
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    width={192}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-24 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#788296]">
                      <span className="text-[#C43914]">{item.category}</span> · {item.author} · {item.date}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold leading-snug text-[#1E2430] transition-colors group-hover:text-[#C43914]">
                      {item.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Column 3: EN VEDETTE (Clean Featured Card with blended Storyset illustration) */}
          <div>
            <SectionRibbon label="En vedette" />
            <div className="overflow-hidden rounded-3xl border border-border bg-[#FAF9F7] text-[#1E2430] shadow-xs">
              <button
                type="button"
                onClick={() => setSelectedArticle(activeFeatured)}
                className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={activeFeatured.image}
                    alt={activeFeatured.imageAlt}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 pt-2">
                  <h3 className="font-display text-lg font-bold leading-snug text-[#1E2430]">
                    {activeFeatured.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#525C6E]">
                    {activeFeatured.excerpt}
                  </p>
                </div>
              </button>
              <div className="flex items-center justify-between border-t border-border/70 px-6 py-4">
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
                        idx === featuredIndex ? 'bg-[#C43914]' : 'bg-[#1E2430]/20 hover:bg-[#1E2430]/45'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(activeFeatured)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#A82E0E] transition hover:text-[#1E2430]"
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
              <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border/60 bg-[#FAF9F7]">
                <img
                  src={selectedArticle.image}
                  alt={selectedArticle.imageAlt}
                  className="h-full w-full object-contain p-2"
                />
              </div>
              <div className="p-6 sm:p-8">
                <DialogHeader>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#788296]">
                    <span className="text-[#C43914]">{selectedArticle.category}</span> · {selectedArticle.author} · {selectedArticle.date}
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
