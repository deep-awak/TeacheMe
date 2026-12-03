import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Mail, ShieldCheck, UsersRound } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';
import type { PublicPage } from '@/types/navigation';
import { publicAsset } from '@/lib/publicAsset';

type NewsItem = {
  id: string;
  category: string;
  date: string;
  title: string;
  summary: string;
  details: string;
  actionLabel: string;
  targetPage: PublicPage;
};

const TEACHME_NEWS: NewsItem[] = [
  {
    id: 'lancement-plateforme',
    category: 'Plateforme',
    date: 'Décembre 2026',
    title: 'TeachMe ouvre son espace public de cours et d’entraide scolaire',
    summary:
      'La plateforme collaborative TeachMe est désormais accessible en ligne pour permettre aux élèves du primaire au lycée de réviser ensemble et d’accéder gratuitement aux ressources publiques.',
    details:
      'Chaque élève peut consulter les fiches et cours vidéo en accès libre sans créer de compte, ou rejoindre son espace personnel pour participer aux sessions de révision en direct et aux classements d’apprentissage.',
    actionLabel: 'Explorer les cours publics',
    targetPage: 'catalog',
  },
  {
    id: 'authentification-google-drive',
    category: 'Nouveautés produit',
    date: 'Décembre 2026',
    title: 'Connexion rapide avec Google et bibliothèque personnelle organisée',
    summary:
      'L’inscription simplifiée avec Google permet de rejoindre sa classe en quelques secondes et de classer ses cours, exercices et documents dans un espace dédié.',
    details:
      'Les utilisateurs peuvent également relier leur compte Google Drive personnel depuis leur profil afin de conserver et partager leurs supports scolaires en toute autonomie.',
    actionLabel: 'Voir les conditions d’accès',
    targetPage: 'confidentialite',
  },
  {
    id: 'ateliers-evenements-direct',
    category: 'Communauté',
    date: 'Novembre 2026',
    title: 'Sessions collaboratives et proposition d’événements éducatifs',
    summary:
      'Mentors, enseignants et étudiants peuvent désormais soumettre des ateliers en ligne ou en présentiel directement depuis l’espace Événements de TeachMe.',
    details:
      'Salons d’orientation, séances de révision ciblées avant les examens et découvertes métiers enrichissent progressivement le calendrier collaboratif de la plateforme.',
    actionLabel: 'Découvrir les événements',
    targetPage: 'events',
  },
];

export function NewsPage({
  onNavigatePage,
  onNavigateSection,
}: {
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
}) {
  return (
    <main className="min-h-[70vh] bg-[#FAF9F7] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <Button
          type="button"
          variant="link"
          onClick={() => onNavigatePage('home')}
          className="h-auto px-0 font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">
              Actualités TeachMe
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Les nouveautés de la plateforme TeachMe
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Suivez l’évolution de TeachMe : nouveaux cours en libre accès, outils d’entraide
              entre élèves, améliorations de sécurité et prochains ateliers éducatifs.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button type="button" onClick={() => onNavigatePage('catalog')} className="rounded-full">
                <BookOpen className="h-4 w-4" />
                Parcourir les cours
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onNavigatePage('events')}
                className="rounded-full"
              >
                <CalendarDays className="h-4 w-4" />
                Voir les événements
              </Button>
            </div>
          </div>

          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
            <img
              src={publicAsset('assets/images/online-collaboration.webp')}
              alt="Élèves collaborant sur la plateforme TeachMe"
              width={1200}
              height={771}
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="mt-12 space-y-6">
          {TEACHME_NEWS.map((item, index) => (
            <Card key={item.id} className="rounded-3xl border-border/80">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="font-semibold text-primary">0{index + 1}. {item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.date}</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground">
                  {item.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-foreground/90">
                  {item.summary}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.details}
                </p>
                <div className="mt-5">
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => onNavigatePage(item.targetPage)}
                    className="h-auto px-0 font-semibold text-[#A82E0E]"
                  >
                    {item.actionLabel}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-10 rounded-3xl border-[#F3CFC4] bg-[#FDF2EE]">
          <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#A82E0E]">
                <UsersRound className="h-4 w-4" />
                <span>Contribuer à TeachMe</span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-foreground">
                Une annonce, un cours ou un atelier à partager ?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                TeachMe évolue grâce aux retours des élèves, mentors et enseignants. Écrivez directement à l’équipe du projet.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="mailto:razafimanantsoaamarah@gmail.com?subject=Actualit%C3%A9%20ou%20contribution%20TeachMe"
                className="inline-flex items-center gap-2 rounded-full bg-[#C43914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#A82E0E]"
              >
                <Mail className="h-4 w-4" />
                Contacter TeachMe
              </a>
              <Button
                type="button"
                variant="outline"
                onClick={() => onNavigateSection('classes')}
                className="rounded-full border-[#F3CFC4] bg-white text-[#A82E0E] hover:bg-white/80"
              >
                <ShieldCheck className="h-4 w-4" />
                Voir les classes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
