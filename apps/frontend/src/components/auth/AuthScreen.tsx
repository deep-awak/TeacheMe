import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { CreateEventProposalInput } from '@teachme/shared';
import { GoogleAuthDialog } from '@/components/auth/GoogleAuthDialog';
import type { AuthMode, PublicPage } from '@/types/navigation';
import { LoadingState } from '@/components/ui';
import { courseIdFromPath, pageFromPath, pathForPage } from '@/components/auth/publicNavigation';
import { useAuthActions, type GoogleSetupProfile } from '@/components/auth/useAuthActions';
import { useDocumentSeo } from '@/hooks/useDocumentSeo';

const PublicPages = lazy(async () => {
  const module = await import('@/components/auth/PublicPages');
  return { default: module.PublicPages };
});

export function AuthScreen() {
  const {
    http, classes, classesLoading, classesError, refreshClasses, publicCourses,
    publicCoursesLoading, publicCoursesError, refreshPublicCourses, notify,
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
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasswordConfirmation, setSetupPasswordConfirmation] = useState('');
  const [setupConsent, setSetupConsent] = useState(false);

  useDocumentSeo(
    page === 'catalog'
      ? {
        title: 'Cours publics — TeachMe',
        description: 'Explorez les cours publics et les ressources pédagogiques TeachMe par classe et matière.',
        canonicalPath: '/cours',
      }
      : page === 'events'
        ? {
          title: 'Événements éducatifs — TeachMe',
          description: 'Découvrez les rencontres, concours et propositions d’événements éducatifs TeachMe.',
          canonicalPath: '/evenements',
        }
        : page === 'conditions'
          ? {
            title: 'Conditions d’utilisation — TeachMe',
            description: 'Consultez les conditions d’utilisation de la plateforme pédagogique TeachMe.',
            canonicalPath: '/conditions',
          }
          : page === 'regles'
            ? {
              title: 'Règles de communauté — TeachMe',
              description: 'Découvrez les règles d’entraide, de respect et de sécurité de la communauté TeachMe.',
              canonicalPath: '/regles',
            }
            : page === 'course'
              ? {
                title: 'Cours — TeachMe',
                description: 'Consultez un cours pédagogique public sur la plateforme TeachMe.',
                canonicalPath: courseId ? `/cours/${courseId}` : '/cours',
              }
              : {
                title: 'TeachMe',
                description: 'Plateforme collaborative d’apprentissage entre pairs pour les étudiants.',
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

  useEffect(() => {
    const url = new URL(window.location.href);
    const authError = url.searchParams.get('authError');
    if (!authError) return;

    setAuthOpen(true);
    setMode('login');
    setErrorMsg(authError === 'account_unavailable'
      ? 'Ce compte est suspendu. Contactez l’équipe TeachMe.'
      : authError === 'registration_required'
        ? 'Aucun profil TeachMe ne correspond à ce compte. Choisissez « Créer un compte » pour demander une inscription.'
        : authError === 'google_not_configured'
          ? 'La connexion Google sera disponible après la configuration des identifiants OAuth par l’administrateur.'
        : 'Connexion Google impossible. Vérifiez la configuration ou réessayez.');
    url.searchParams.delete('authError');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, []);

  const navigatePage = (nextPage: PublicPage) => {
    const nextPath = pathForPage(nextPage);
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
      window.history.pushState(null, '', '/');
      setPage('home');
      setCourseId(null);
      window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' }), 0);
      return;
    }
    if (section === 'accueil') window.scrollTo({ top: 0, behavior: 'smooth' });
    else document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
  };
  const openCourse = (nextCourseId: string) => {
    window.history.pushState(null, '', `/cours/${encodeURIComponent(nextCourseId)}`);
    setCourseId(nextCourseId);
    setPage('course');
    window.scrollTo({ top: 0 });
  };
  const submitEventProposal = async (input: CreateEventProposalInput) => {
    await http.createEventProposal(input);
    notify('Votre proposition a bien été transmise à l’équipe TeachMe.', 'success');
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
    setSetupPassword,
    setSetupPasswordConfirmation,
    loginIdentifiant,
    loginPassword,
    setupToken,
    googleProfile,
    setupNomComplet,
    setupClasseId,
    setupPassword,
    setupPasswordConfirmation,
    setupConsent,
  });

  return (
    <>
      <Suspense fallback={<LoadingState label="Chargement de la page publique…" />}>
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
      </Suspense>
      <GoogleAuthDialog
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
        setupPassword={setupPassword}
        setupPasswordConfirmation={setupPasswordConfirmation}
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
        onSetupPasswordChange={setSetupPassword}
        onSetupConfirmationChange={setSetupPasswordConfirmation}
        onSetupConsentChange={setSetupConsent}
        onRetryClasses={() => void refreshClasses()}
        onLogin={authActions.handleLogin}
        onGoogleAuth={(intent) => void authActions.handleGoogleAuth(intent)}
        onStartPendingGoogleSetup={() => {
          setErrorMsg(null);
          setInfoMsg(null);
          setMode('google-setup');
        }}
        onGoogleSetup={authActions.handleGooglePasswordSetup}
      />
    </>
  );
}
