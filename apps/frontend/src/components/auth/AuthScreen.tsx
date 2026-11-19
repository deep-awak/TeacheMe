import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from '@/context/AppContext';
import type { CreateEventProposalInput } from '@teachme/shared';
import { AuthDialog } from '@/components/auth/AuthDialog';
import type { AuthMode, PublicPage } from '@/types/navigation';
import { LoadingState } from '@/components/ui';
import { courseIdFromPath, pageFromPath, pathForPage } from '@/components/auth/publicNavigation';
import { useAuthActions } from '@/components/auth/useAuthActions';
import { useDocumentSeo } from '@/hooks/useDocumentSeo';

const PublicPages = lazy(async () => {
  const module = await import('@/components/auth/PublicPages');
  return { default: module.PublicPages };
});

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
  const [loginIdentifiant, setLoginIdentifiant] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regIdentifiant, setRegIdentifiant] = useState('');
  const [regEmailFoyer, setRegEmailFoyer] = useState('');
  const [regNomComplet, setRegNomComplet] = useState('');
  const [regClasseId, setRegClasseId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirmation, setRegPasswordConfirmation] = useState('');
  const [regConsent, setRegConsent] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationPassword, setVerificationPassword] = useState('');
  const [verificationPasswordConfirmation, setVerificationPasswordConfirmation] = useState('');
  const [resendEmail, setResendEmail] = useState('');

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
                  title: 'TeachMe — Les Enfants du Soleil Madagascar',
                  description: 'Plateforme collaborative d’apprentissage entre pairs pour les étudiants bénéficiaires de l’ONG Les Enfants du Soleil Madagascar.',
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
    setMode(nextMode);
    setAuthOpen(true);
  };
  const authActions = useAuthActions({
    http, setUser, notify, setSubmitting, setError: setErrorMsg, setMode,
    loginIdentifiant, loginPassword, regIdentifiant, regEmailFoyer, regNomComplet,
    regClasseId, regPassword, regPasswordConfirmation, regConsent,
    verificationEmail, verificationCode, verificationPassword, verificationPasswordConfirmation, resendEmail,
    setVerificationEmail, setVerificationCode,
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
      <AuthDialog
        open={authOpen}
        mode={mode} submitting={submitting} error={errorMsg}
        classes={classes} classesLoading={classesLoading} classesError={classesError}
        loginIdentifiant={loginIdentifiant} loginPassword={loginPassword}
        regIdentifiant={regIdentifiant} regEmailFoyer={regEmailFoyer} regNomComplet={regNomComplet}
        regClasseId={regClasseId} regPassword={regPassword} regPasswordConfirmation={regPasswordConfirmation}
        regConsent={regConsent} verificationEmail={verificationEmail} verificationCode={verificationCode}
        verificationPassword={verificationPassword}
        verificationPasswordConfirmation={verificationPasswordConfirmation} resendEmail={resendEmail}
        onClose={() => setAuthOpen(false)} onModeChange={(nextMode) => { setMode(nextMode); setErrorMsg(null); }}
        onLoginIdChange={setLoginIdentifiant} onLoginPasswordChange={setLoginPassword}
        onRegisterIdChange={setRegIdentifiant} onRegisterEmailChange={setRegEmailFoyer}
        onRegisterNameChange={setRegNomComplet} onRegisterClassChange={setRegClasseId}
        onRegisterPasswordChange={setRegPassword} onRegisterConfirmationChange={setRegPasswordConfirmation}
        onConsentChange={setRegConsent} onVerificationPasswordChange={setVerificationPassword}
        onVerificationEmailChange={setVerificationEmail}
        onVerificationCodeChange={(value) => setVerificationCode(value.replace(/\D/g, '').slice(0, 6))}
        onVerificationConfirmationChange={setVerificationPasswordConfirmation}
        onResendEmailChange={setResendEmail}
        onResendEmailStart={() => { setResendEmail(verificationEmail || regEmailFoyer); setMode('resend'); setErrorMsg(null); }}
        onRetryClasses={() => void refreshClasses()}
        onLogin={authActions.handleLogin} onRegister={authActions.handleRegister}
        onVerify={authActions.handleVerifyEmail} onResend={authActions.handleResendVerification}
      />
    </>
  );
}
