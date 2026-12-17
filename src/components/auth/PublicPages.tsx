import { ArrowLeft } from 'lucide-react';
import { Button, Card, CardContent, FeedbackAlert } from '@/components/ui';
import { SiteHeader } from '@/components/auth/SiteHeader';
import { HomePage } from '@/components/auth/HomePage';
import { NewsPage } from '@/components/auth/NewsPage';
import { NotFoundPage } from '@/components/auth/NotFoundPage';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CourseCatalogPage } from '@/features/courses/CourseCatalogPage';
import { CoursePlayerPage } from '@/features/courses/CoursePlayerPage';
import { EventsPage } from '@/features/events/EventsPage';
import type { Course, CreateEventProposalInput, SchoolClass } from '@/shared';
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

type LegalPageKey = 'conditions' | 'confidentialite' | 'mentions-legales' | 'regles';

const LEGAL_PAGES: Record<
  LegalPageKey,
  {
    title: string;
    intro: string;
    notice: string;
    sections: Array<{ title: string; text: string }>;
  }
> = {
  conditions: {
    title: 'Conditions d’utilisation',
    intro:
      'Ces conditions précisent le cadre d’utilisation de la plateforme éducative Hiboss et les engagements attendus de chaque utilisateur.',
    notice:
      'Pour toute question relative aux présentes conditions d’utilisation, contactez l’équipe Hiboss à l’adresse contact@hiboss.mg.',
    sections: [
      {
        title: '1. Compte et accès',
        text: 'Chaque utilisateur accède à Hiboss avec un compte personnel. Les apprenants, mentors et étudiants peuvent s’inscrire et se connecter via Google ou avec leurs identifiants personnels. Vous êtes responsable de la confidentialité de vos accès.',
      },
      {
        title: '2. Usage pédagogique',
        text: 'Hiboss est un espace dédié à l’apprentissage collaboratif, au partage de supports de cours et aux séances de révision entre pairs. Tout usage commercial non autorisé, automatisé ou contraire à la finalité éducative est interdit.',
      },
      {
        title: '3. Ressources et contenus',
        text: 'Ne publiez que des documents et messages que vous êtes autorisé à partager. Respectez les droits des auteurs ainsi que la vie privée des autres participants. Tout contenu inapproprié peut être retiré sans préavis.',
      },
      {
        title: '4. Données et confidentialité',
        text: 'Les données saisies lors de l’inscription et de l’utilisation du service sont traitées uniquement pour fournir les fonctionnalités éducatives de Hiboss, conformément à notre politique de confidentialité.',
      },
      {
        title: '5. Disponibilité et modération',
        text: 'L’administration de Hiboss peut suspendre un accès en cas de non-respect des règles ou d’usage abusif. La plateforme peut évoluer ou faire l’objet d’opérations de maintenance technique.',
      },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    intro:
      'Hiboss accorde une importance particulière à la protection de vos données personnelles et à la transparence sur les informations utilisées lors de la connexion Google.',
    notice:
      'Responsable du traitement et contact confidentialité : contact@hiboss.mg.',
    sections: [
      {
        title: '1. Données collectées',
        text: 'Lors de votre inscription ou connexion avec Google, Hiboss reçoit uniquement les informations nécessaires à la création et à l’identification de votre profil : votre nom complet, votre adresse email et votre niveau scolaire (classe sélectionnée).',
      },
      {
        title: '2. Utilisation des données Google et Google Drive',
        text: 'Votre adresse email et votre nom servent exclusivement à vous authentifier et à personnaliser votre espace d’apprentissage. Si vous choisissez de relier votre compte Google Drive depuis votre profil, l’accès est utilisé uniquement pour enregistrer et consulter vos propres documents pédagogiques dans votre bibliothèque.',
      },
      {
        title: '3. Partage et sécurité des informations',
        text: 'Hiboss ne vend, ne loue et ne cède aucune donnée personnelle à des tiers à des fins publicitaires ou commerciales. Les sessions utilisent des cookies sécurisés et les échanges sont protégés par chiffrement HTTPS.',
      },
      {
        title: '4. Conservation et suppression',
        text: 'Vos données sont conservées tant que votre compte reste actif sur Hiboss. Vous pouvez demander l’accès, la rectification ou la suppression complète de votre compte et des données associées à tout moment.',
      },
      {
        title: '5. Exercer vos droits',
        text: 'Pour toute demande liée à vos données personnelles ou au retrait de votre consentement, écrivez à contact@hiboss.mg.',
      },
    ],
  },
  'mentions-legales': {
    title: 'Mentions légales',
    intro:
      'Informations légales relatives à l’édition, à l’hébergement et au fonctionnement de la plateforme numérique indépendante Hiboss.',
    notice:
      'Contact officiel de l’éditeur Hiboss : contact@hiboss.mg.',
    sections: [
      {
        title: '1. Éditeur de la plateforme',
        text: 'Hiboss est une plateforme éducative collaborative indépendante dédiée à l’entraide scolaire et au partage de ressources pédagogiques en ligne. Responsable de la publication : Amarah Razafimanantsoa (contact : contact@hiboss.mg).',
      },
      {
        title: '2. Hébergement',
        text: 'L’interface web publique de Hiboss est hébergée via GitHub Pages (GitHub, Inc.) et les services applicatifs API sont hébergés sur une infrastructure cloud sécurisée.',
      },
      {
        title: '3. Propriété intellectuelle',
        text: 'Les marques, logos, interfaces, textes et visuels propres à Hiboss sont protégés. Les cours et documents partagés par les contributeurs restent sous la responsabilité de leurs auteurs respectifs.',
      },
      {
        title: '4. Signalement et contact',
        text: 'Pour signaler un contenu, poser une question technique ou contacter l’administration de la plateforme, adressez un message à contact@hiboss.mg.',
      },
    ],
  },
  regles: {
    title: 'Règles de la communauté',
    intro:
      'Ces règles favorisent un espace d’apprentissage respectueux, bienveillant et constructif pour l’ensemble des utilisateurs de Hiboss.',
    notice:
      'Pour signaler un comportement ou demander de l’aide, écrivez directement à contact@hiboss.mg.',
    sections: [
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
        text: 'Si un contenu ou un comportement vous préoccupe, informez rapidement l’équipe Hiboss à l’adresse contact@hiboss.mg afin qu’elle puisse intervenir.',
      },
    ],
  },
};

function PolicyPage({ page, onNavigatePage }: { page: LegalPageKey; onNavigatePage: (page: PublicPage) => void }) {
  const content = LEGAL_PAGES[page];
  return (
    <main className="min-h-[65vh] px-[clamp(1rem,4vw,3.5rem)] py-12 lg:py-16">
      <div className="mx-auto w-full max-w-4xl">
        <Button type="button" variant="link" onClick={() => onNavigatePage('home')} className="h-auto px-0 font-semibold">
          <ArrowLeft className="h-4 w-4" />
          Retour à l’accueil
        </Button>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          Hiboss
        </p>
        <h1 className="mt-3 font-display text-[clamp(1.75rem,4.5vw,3rem)] leading-tight font-bold tracking-tight text-foreground">
          {content.title}
        </h1>
        <p className="mt-5 max-w-3xl text-[clamp(0.9rem,1.2vw,1.05rem)] leading-relaxed text-muted-foreground">
          {content.intro}
        </p>
        <div className="mt-9 space-y-6">
          {content.sections.map((section) => (
            <Card key={section.title} className="rounded-3xl">
              <CardContent>
                <h2 className="font-display text-[clamp(1.35rem,3.2vw,2.25rem)] leading-snug font-bold text-foreground">{section.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{section.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <FeedbackAlert tone="info" className="mt-8 border-[#BAE6FD] bg-[#E0F2FE] text-[#0369A1]">
          {content.notice}
        </FeedbackAlert>
      </div>
    </main>
  );
}

export function PublicPages(props: PublicPagesProps) {
  const { page, courseId, onNavigatePage, onNavigateSection, onOpenAuth, http } = props;
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F7FBFF] text-[#0F172A]">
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
      ) : page === 'actualites' ? (
        <>
          <SiteHeader {...props} />
          <NewsPage
            onNavigatePage={onNavigatePage}
            onNavigateSection={onNavigateSection}
          />
        </>
      ) : page === 'home' ? (
        <HomePage {...props} />
      ) : page === 'not-found' ? (
        <>
          <SiteHeader {...props} />
          <NotFoundPage
            onBack={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                onNavigatePage('home');
              }
            }}
            onGoHome={() => onNavigatePage('home')}
          />
        </>
      ) : (
        <>
          <SiteHeader {...props} />
          <PolicyPage page={page} onNavigatePage={onNavigatePage} />
        </>
      )}
      <div className={page === 'home' ? 'hidden lg:block' : undefined}>
        <SiteFooter
          onNavigatePage={onNavigatePage}
          onNavigateSection={onNavigateSection}
        />
      </div>
    </div>
  );
}
