import { useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { CreateEventProposalInput } from '@/shared';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { PublicPages } from '@/components/auth/PublicPages';
import type { AuthMode, PublicPage } from '@/types/navigation';
import {
  courseIdFromPath,
  pageFromPath,
  pathForPage,
  stripBasePath,
  withBasePath,
} from '@/components/auth/publicNavigation';
import { useAuthActions, type GoogleSetupProfile } from '@/components/auth/useAuthActions';
import { useDocumentSeo } from '@/hooks/useDocumentSeo';

export function AuthScreen() {
  const {
    http, classes, classesLoading, classesError, refreshClasses, publicCourses,
    publicCoursesLoading, publicCoursesError, refreshPublicCourses, setUser, notify,
  } = useApp();
  const [page, setPage] = useState<PublicPage>(() => pageFromPath(window.location.pathname));
  const [courseId, setCourseId] = useState<string | null>(() => courseIdFromPath(window.location.pathname));
  const [authOpen, setAuthOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loginIdentifiant, setLoginIdentifiant] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [googleProfile, setGoogleProfile] = useState<GoogleSetupProfile | null>(null);
  const [setupNomComplet, setSetupNomComplet] = useState('');
  const [setupClasseId, setSetupClasseId] = useState('');
  const [setupConsent, setSetupConsent] = useState(false);

  useDocumentSeo(
    page === 'catalog'
      ? {
        title: 'Cours publics et ressources scolaires — Hiboss',
        description: 'Explorez les cours publics et ressources pédagogiques Hiboss classés par niveau scolaire et matière pour réviser gratuitement.',
        canonicalPath: '/cours',
      }
      : page === 'events'
        ? {
          title: 'Événements et ateliers éducatifs — Hiboss',
          description: 'Découvrez les rencontres en direct, concours et ateliers d’orientation organisés avec la communauté éducative Hiboss.',
          canonicalPath: '/evenements',
        }
        : page === 'actualites'
          ? {
            title: 'Actualités et nouveautés — Hiboss',
            description: 'Suivez les dernières actualités, nouveautés produit et événements éducatifs de la plateforme collaborative Hiboss.',
            canonicalPath: '/actualites',
          }
          : page === 'confidentialite'
            ? {
              title: 'Politique de confidentialité — Hiboss',
              description: 'Découvrez comment Hiboss protège vos données personnelles et gère les informations de connexion Google en toute transparence.',
              canonicalPath: '/confidentialite',
            }
            : page === 'mentions-legales'
              ? {
                title: 'Mentions légales — Hiboss',
                description: 'Consultez les mentions légales, informations d’édition et coordonnées de contact de la plateforme éducative Hiboss.',
                canonicalPath: '/mentions-legales',
              }
              : page === 'conditions'
                ? {
                  title: 'Conditions d’utilisation — Hiboss',
                  description: 'Consultez les conditions d’utilisation et les engagements de la plateforme collaborative d’entraide scolaire Hiboss.',
                  canonicalPath: '/conditions',
                }
                : page === 'regles'
                  ? {
                    title: 'Règles de la communauté — Hiboss',
                    description: 'Découvrez les règles d’entraide, de bienveillance et de sécurité partagées par les élèves et mentors sur Hiboss.',
                    canonicalPath: '/regles',
                  }
                  : page === 'course'
                    ? {
                      title: 'Cours pédagogique en ligne — Hiboss',
                      description: 'Suivez un cours pédagogique public en ligne avec supports et vidéos éducatives sur la plateforme Hiboss.',
                      canonicalPath: courseId ? `/cours/${courseId}` : '/cours',
                    }
                    : page === 'not-found'
                      ? {
                        title: 'Page introuvable (404) — Hiboss',
                        description: 'La page demandée est introuvable sur Hiboss. Reviens à l’accueil pour explorer les cours et révisions.',
                        canonicalPath: '/',
                      }
                      : {
                        title: 'Hiboss – L’école, notre plus bel héritage',
                        description: 'Sur Hiboss, du malagasy « boss » (allons à l’école), accédez à la source de savoir incontestable : cours gratuits du CP à la Terminale, révisions en direct et entraide scolaire.',
                        canonicalPath: '/',
                      },
  );

  useEffect(() => {
    const handlePopState = () => {
      setPage(pageFromPath(window.location.pathname));
      setCourseId(courseIdFromPath(window.location.pathname));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigatePage = (nextPage: PublicPage) => {
    const nextPath = withBasePath(pathForPage(nextPage));
    if (window.location.pathname !== nextPath) window.history.pushState(null, '', nextPath);
    setPage(nextPage);
    setCourseId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const navigateSection = (section: string) => {
    if (section === 'catalog' || section === 'evenements') {
      navigatePage(section === 'catalog' ? 'catalog' : 'events');
      return;
    }
    if (page !== 'home') {
      if (stripBasePath(window.location.pathname) !== '/') {
        window.history.pushState(null, '', withBasePath('/'));
      }
      setPage('home');
      setCourseId(null);
      window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' }), 0);
      return;
    }
    if (section === 'accueil') window.scrollTo({ top: 0, behavior: 'smooth' });
    else document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
  };
  const openCourse = (nextCourseId: string) => {
    window.history.pushState(null, '', withBasePath(`/cours/${encodeURIComponent(nextCourseId)}`));
    setCourseId(nextCourseId);
    setPage('course');
    window.scrollTo({ top: 0 });
  };
  const submitEventProposal = async (input: CreateEventProposalInput) => {
    await http.createEventProposal(input);
    notify('Votre proposition a bien été transmise à l’équipe Hiboss.', 'success');
  };
  const openAuth = (nextMode: AuthMode) => {
    setErrorMsg(null);
    if (nextMode === 'login' || nextMode === 'register') {
      setInfoMsg(null);
      setSetupToken('');
      setGoogleProfile(null);
    }
    setMode(nextMode);
    setAuthOpen(true);
  };

  const authActions = useAuthActions({
    http,
    setUser,
    notify,
    setSubmitting,
    setError: setErrorMsg,
    setInfo: setInfoMsg,
    setMode,
    setLoginIdentifiant,
    setLoginPassword,
    setSetupToken,
    setGoogleProfile,
    setSetupNomComplet,
    loginIdentifiant,
    loginPassword,
    setupToken,
    googleProfile,
    setupNomComplet,
    setupClasseId,
    setupConsent,
  });

  return (
    <>
      <PublicPages
        page={page} courseId={courseId} onNavigatePage={navigatePage}
        onNavigateSection={navigateSection} onOpenCourse={openCourse}
        onSubmitEventProposal={submitEventProposal} onOpenAuth={openAuth}
        http={http}
        classes={classes} classesLoading={classesLoading} classesError={classesError}
        onRefreshClasses={() => void refreshClasses()} publicCourses={publicCourses}
        publicCoursesLoading={publicCoursesLoading} publicCoursesError={publicCoursesError}
        onRefreshPublicCourses={() => void refreshPublicCourses()}
      />
      <AuthDialog
        open={authOpen}
        mode={mode}
        submitting={submitting}
        error={errorMsg}
        info={infoMsg}
        classes={classes}
        classesLoading={classesLoading}
        classesError={classesError}
        loginIdentifiant={loginIdentifiant}
        loginPassword={loginPassword}
        googleProfile={googleProfile}
        hasPendingGoogleSetup={Boolean(setupToken && googleProfile)}
        setupNomComplet={setupNomComplet}
        setupClasseId={setupClasseId}
        setupConsent={setupConsent}
        onClose={() => setAuthOpen(false)}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          setErrorMsg(null);
          if (nextMode === 'login' || nextMode === 'register') {
            setInfoMsg(null);
            setSetupToken('');
            setGoogleProfile(null);
          }
        }}
        onLoginIdChange={setLoginIdentifiant}
        onLoginPasswordChange={setLoginPassword}
        onSetupNameChange={setSetupNomComplet}
        onSetupClassChange={setSetupClasseId}
        onSetupConsentChange={setSetupConsent}
        onRetryClasses={() => void refreshClasses()}
        onLogin={authActions.handleLogin}
        onGoogleAuth={(intent) => void authActions.handleGoogleAuth(intent)}
        onStartPendingGoogleSetup={() => {
          setErrorMsg(null);
          setInfoMsg(null);
          setMode('google-setup');
        }}
        onGoogleSetup={authActions.handleGoogleProfileSetup}
      />
    </>
  );
}
