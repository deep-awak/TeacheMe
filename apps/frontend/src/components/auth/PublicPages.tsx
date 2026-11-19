import { ArrowLeft } from 'lucide-react';
import { Button, Card, CardContent, FeedbackAlert } from '@/components/ui';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomePage } from '@/components/auth/HomePage';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CourseCatalogPage } from '@/features/courses/CourseCatalogPage';
import { CoursePlayerPage } from '@/features/courses/CoursePlayerPage';
import { EventsPage } from '@/features/events/EventsPage';
import type { Course, CreateEventProposalInput, SchoolClass } from '@teachme/shared';
import type { HttpClient } from '@/lib/httpClient';
import type { AuthMode, PublicPage } from '@/types/navigation';

export type { AuthMode, PublicPage } from '@/types/navigation';

export type PublicPagesProps = {
  page: PublicPage;
  courseId: string | null;
  onNavigatePage: (page: PublicPage) => void;
  onNavigateSection: (section: string) => void;
  onOpenCourse: (courseId: string) => void;
  onSubmitEventProposal: (input: CreateEventProposalInput) => Promise<void>;
  onOpenAuth: (mode: AuthMode) => void;
  http: HttpClient;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
  onRefreshClasses: () => void;
  publicCourses: Course[];
  publicCoursesLoading: boolean;
  publicCoursesError: string | null;
  onRefreshPublicCourses: () => void;
};

function PolicyPage({ page, onNavigatePage }: { page: 'conditions' | 'regles'; onNavigatePage: (page: PublicPage) => void }) {
  const isConditions = page === 'conditions';
  return (
    <main className="min-h-[65vh] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <Button type="button" variant="link" onClick={() => onNavigatePage('home')} className="h-auto px-0 font-semibold">
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          TeachMe · Les Enfants du Soleil Madagascar
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {isConditions ? 'Conditions d’utilisation' : 'Règles de la communauté'}
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground">
          {isConditions
            ? 'Ces conditions expliquent le cadre d’utilisation de TeachMe et les engagements attendus de chaque membre.'
            : 'Ces règles favorisent un espace d’apprentissage respectueux, sûr et accueillant pour tous.'}
        </p>
        <div className="mt-9 space-y-6">
          {(isConditions ? conditionsSections : rulesSections).map((section) => (
            <Card key={section.title} className="rounded-3xl">
              <CardContent>
                <h2 className="font-display text-xl font-semibold text-foreground">{section.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{section.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <FeedbackAlert tone="info" className="mt-8 border-[#F3CFC4] bg-[#FDF2EE] text-[#A82E0E]">
          Ces informations constituent une base de présentation et doivent être validées par l’ONG avant toute publication comme document juridique officiel.
        </FeedbackAlert>
      </div>
    </main>
  );
}

const conditionsSections = [
  {
    title: '1. Compte et accès',
    text: 'Chaque membre utilise un compte personnel avec un identifiant unique et une adresse email de contact. Les adresses personnelles ne peuvent être utilisées que pour un seul compte; les adresses de l’ONG suivent les règles prévues pour les comptes concernés. Les informations communiquées doivent être exactes. Les inscriptions publiques sont activées après la création d’un mot de passe. Les comptes bénéficiaires créés par l’équipe autorisée conservent leur procédure de vérification et de validation.',
  },
  {
    title: '2. Usage pédagogique',
    text: 'TeachMe sert à apprendre, partager des ressources et participer à des activités d’entraide scolaire. Chaque membre est responsable des actions réalisées avec son compte et doit préserver la confidentialité de ses moyens de connexion.',
  },
  {
    title: '3. Ressources et contenus',
    text: 'Ne publiez que des contenus que vous êtes autorisé à partager. Respectez le travail de leurs auteurs, les droits applicables et la vie privée des personnes représentées. Les contenus contraires à ces conditions peuvent être retirés.',
  },
  {
    title: '4. Données et confidentialité',
    text: 'Les informations de compte sont utilisées pour faire fonctionner les services éducatifs. Les documents scolaires déposés dans l’espace dédié sont chiffrés; leur accès est réservé aux rôles autorisés par la plateforme.',
  },
  {
    title: '5. Sécurité et disponibilité',
    text: 'L’équipe peut restreindre ou suspendre un compte en cas d’utilisation abusive, de risque pour un membre ou de non-respect des règles. La plateforme peut évoluer ou être temporairement indisponible pour maintenance.',
  },
];

const rulesSections = [
  {
    title: 'Respecter chaque membre',
    text: 'Échangez avec bienveillance. Les insultes, menaces, discriminations, intimidations et comportements de harcèlement n’ont pas leur place dans les cours, les sessions ou les espaces de discussion.',
  },
  {
    title: 'Partager de façon responsable',
    text: 'Publiez des ressources utiles à l’apprentissage et vérifiez que vous avez le droit de les partager. N’usurpez pas l’identité d’une autre personne et ne diffusez pas de contenus trompeurs ou dangereux.',
  },
  {
    title: 'Protéger les informations personnelles',
    text: 'Ne publiez pas les coordonnées, images, identifiants ou documents scolaires d’une autre personne sans son accord. Gardez vos informations de connexion privées.',
  },
  {
    title: 'Contribuer aux sessions d’entraide',
    text: 'Respectez les horaires, les consignes de l’animateur et le temps de parole de chacun. Le partage d’écran et les ressources de la session doivent rester liés à son objectif éducatif.',
  },
  {
    title: 'Signaler un problème',
    text: 'Si un contenu ou un comportement vous préoccupe, informez l’équipe éducative ou le responsable ONG de votre établissement afin qu’il puisse vous accompagner.',
  },
];

export function PublicPages(props: PublicPagesProps) {
  const { page, courseId, onNavigatePage, onNavigateSection, onOpenAuth, http } = props;
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1E2430]">
      {page === 'course' ? (
        <CoursePlayerPage
          http={http}
          courseId={courseId}
          courses={props.publicCourses}
          loading={props.publicCoursesLoading}
          error={props.publicCoursesError}
          onOpenCourse={props.onOpenCourse}
          onBackToCourses={() => onNavigateSection('catalog')}
          onRetry={props.onRefreshPublicCourses}
          onLogin={() => onOpenAuth('login')}
        />
      ) : page === 'catalog' ? (
        <CourseCatalogPage
          http={http}
          courses={props.publicCourses}
          classes={props.classes}
          onOpenCourse={props.onOpenCourse}
          onBackHome={() => onNavigatePage('home')}
          onLogin={() => onOpenAuth('login')}
        />
      ) : page === 'events' ? (
        <>
          <SiteHeader {...props} />
          <EventsPage
            onNavigateHome={() => onNavigatePage('home')}
            onSubmitProposal={props.onSubmitEventProposal}
          />
        </>
      ) : page === 'home' ? (
        <HomePage {...props} />
      ) : (
        <>
          <SiteHeader {...props} />
          <PolicyPage page={page} onNavigatePage={onNavigatePage} />
        </>
      )}
      <SiteFooter
        onNavigatePage={onNavigatePage}
        onNavigateSection={onNavigateSection}
      />
    </div>
  );
}
