import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HttpApiError } from '../../lib/httpClient';
import {
  LoginSchema,
  RegisterSchema,
  ResendVerificationSchema,
  VerifyEmailSchema,
  type CreateEventProposalInput,
} from '../../shared/schemas';
import { AuthMode, PublicPage, PublicPages } from './PublicPages';

const courseIdFromPath = (pathname: string): string | null =>
  pathname.match(/^\/cours\/([^/]+)\/?$/)?.[1] ?? null;

const pageFromPath = (pathname: string): PublicPage => {
  if (pathname === '/cours' || pathname === '/cours/') return 'catalog';
  if (pathname === '/evenements' || pathname === '/evenements/') return 'events';
  if (courseIdFromPath(pathname)) return 'course';
  if (pathname === '/conditions') return 'conditions';
  if (pathname === '/regles') return 'regles';
  return 'home';
};

const pathForPage = (page: PublicPage) => {
  if (page === 'conditions') return '/conditions';
  if (page === 'regles') return '/regles';
  if (page === 'catalog') return '/cours';
  if (page === 'events') return '/evenements';
  return '/';
};

const fieldClassName =
  'w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10';

export function AuthScreen() {
  const {
    http,
    classes,
    classesLoading,
    classesError,
    refreshClasses,
    publicCourses,
    publicCoursesLoading,
    publicCoursesError,
    refreshPublicCourses,
    setUser,
    notify,
  } = useApp();
  const dialogRef = useRef<HTMLElement>(null);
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
  const [verificationToken, setVerificationToken] = useState('');
  const [verificationPassword, setVerificationPassword] = useState('');
  const [verificationPasswordConfirmation, setVerificationPasswordConfirmation] = useState('');
  const [resendEmail, setResendEmail] = useState('');

  const effectiveClassId = regClasseId;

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
    const token = new URLSearchParams(window.location.hash.slice(1)).get('verifyEmail');
    if (!token) return;
    setVerificationToken(token);
    setMode('verify');
    setAuthOpen(true);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }, []);

  useEffect(() => {
    if (!authOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled]), select:not([disabled])')?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAuthOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), select:not([disabled])',
      ));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [authOpen]);

  const navigatePage = (nextPage: PublicPage) => {
    const nextPath = pathForPage(nextPage);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    setPage(nextPage);
    setCourseId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateSection = (section: string) => {
    if (section === 'catalog') {
      navigatePage('catalog');
      return;
    }
    if (section === 'evenements') {
      navigatePage('events');
      return;
    }
    if (page !== 'home') {
      window.history.pushState(null, '', '/');
      setPage('home');
      setCourseId(null);
      window.setTimeout(() => {
        document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
      }, 0);
      return;
    }
    if (section === 'accueil') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    }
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

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    const parsed = LoginSchema.safeParse({ identifiant: loginIdentifiant, password: loginPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Champs invalides.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await http.login(parsed.data);
      setUser(response.user);
      notify(`Bienvenue, ${response.user.nomComplet}`, 'success');
    } catch (error) {
      setErrorMsg(error instanceof HttpApiError ? error.message : 'Connexion impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    const parsed = RegisterSchema.safeParse({
      identifiant: regIdentifiant,
      emailFoyer: regEmailFoyer,
      nomComplet: regNomComplet,
      classeId: effectiveClassId,
      password: regPassword,
      confirmationMotDePasse: regPasswordConfirmation,
      consentementMineur: regConsent,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await http.register(parsed.data);
      setUser(response.user);
      notify(response.message, 'success');
    } catch (error) {
      setErrorMsg(error instanceof HttpApiError ? error.message : 'Inscription impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    if (verificationPassword !== verificationPasswordConfirmation) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }
    const parsed = VerifyEmailSchema.safeParse({
      token: verificationToken,
      password: verificationPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Lien ou mot de passe invalide.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await http.verifyEmail(parsed.data);
      setUser(response.user);
      notify(`Adresse vérifiée. Bienvenue, ${response.user.nomComplet}.`, 'success');
    } catch (error) {
      setErrorMsg(error instanceof HttpApiError ? error.message : 'Vérification impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg(null);
    const parsed = ResendVerificationSchema.safeParse({ email: resendEmail });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Adresse email invalide.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await http.resendVerification(parsed.data.email);
      notify(response.message, 'success');
      setMode('login');
    } catch (error) {
      setErrorMsg(error instanceof HttpApiError ? error.message : 'Envoi impossible.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PublicPages
        page={page}
        courseId={courseId}
        onNavigatePage={navigatePage}
        onNavigateSection={navigateSection}
        onOpenCourse={openCourse}
        onSubmitEventProposal={submitEventProposal}
        onOpenAuth={openAuth}
        classes={classes}
        classesLoading={classesLoading}
        classesError={classesError}
        onRefreshClasses={() => { void refreshClasses(); }}
        publicCourses={publicCourses}
        publicCoursesLoading={publicCoursesLoading}
        publicCoursesError={publicCoursesError}
        onRefreshPublicCourses={() => { void refreshPublicCourses(); }}
      />
      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E2430]/65 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAuthOpen(false);
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-dialog-title"
            className="my-auto w-full max-w-lg rounded-3xl border border-white/50 bg-white p-5 shadow-2xl shadow-black/20 sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#C43914]">Bienvenue sur TeachMe</p>
                <h2 id="auth-dialog-title" className="mt-1 font-display text-2xl font-bold text-[#1E2430]">
                  {mode === 'login' ? 'Se connecter' : mode === 'register' ? 'Créer un compte' : mode === 'verify' ? 'Vérifier votre adresse' : 'Recevoir un nouveau lien'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                aria-label="Fermer la fenêtre"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#525C6E] transition hover:bg-[#F3F1ED] hover:text-[#1E2430] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(mode === 'login' || mode === 'register') && (
              <div className="mt-6 flex rounded-xl bg-[#F3F1ED] p-1">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorMsg(null); }}
                  aria-pressed={mode === 'login'}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === 'login' ? 'bg-white text-[#1E2430] shadow-sm' : 'text-[#525C6E] hover:text-[#1E2430]'}`}
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setErrorMsg(null); }}
                  aria-pressed={mode === 'register'}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white text-[#1E2430] shadow-sm' : 'text-[#525C6E] hover:text-[#1E2430]'}`}
                >
                  Créer un compte
                </button>
              </div>
            )}

            {errorMsg && (
              <div role="alert" className="mt-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
                {errorMsg}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="login-id" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Identifiant personnel</label>
                  <input id="login-id" type="text" autoComplete="username" required value={loginIdentifiant} onChange={(event) => setLoginIdentifiant(event.target.value)} placeholder="Votre identifiant" className={fieldClassName} />
                </div>
                <div>
                  <label htmlFor="login-pw" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Mot de passe</label>
                  <input id="login-pw" type="password" autoComplete="current-password" required value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} placeholder="Votre mot de passe" className={fieldClassName} />
                </div>
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? 'Connexion en cours...' : 'Accéder à TeachMe'}
                </button>
                <button type="button" onClick={() => { setResendEmail(regEmailFoyer); setMode('resend'); setErrorMsg(null); }} className="w-full text-center text-sm font-medium text-[#A82E0E] hover:underline">
                  Renvoyer le lien de vérification
                </button>
              </form>
            ) : mode === 'verify' ? (
              <form onSubmit={handleVerifyEmail} className="mt-5 space-y-4">
                <p className="text-sm leading-relaxed text-[#525C6E]">Choisissez un mot de passe d’au moins 12 caractères pour activer votre compte.</p>
                <div>
                  <label htmlFor="verify-pw" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nouveau mot de passe</label>
                  <input id="verify-pw" type="password" autoComplete="new-password" required value={verificationPassword} onChange={(event) => setVerificationPassword(event.target.value)} className={fieldClassName} />
                </div>
                <div>
                  <label htmlFor="verify-pw-confirm" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Confirmer le mot de passe</label>
                  <input id="verify-pw-confirm" type="password" autoComplete="new-password" required value={verificationPasswordConfirmation} onChange={(event) => setVerificationPasswordConfirmation(event.target.value)} className={fieldClassName} />
                </div>
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? 'Vérification...' : 'Vérifier et activer mon compte'}
                </button>
              </form>
            ) : mode === 'resend' ? (
              <form onSubmit={handleResendVerification} className="mt-5 space-y-4">
                <p className="text-sm leading-relaxed text-[#525C6E]">Saisissez l’adresse email utilisée lors de l’inscription.</p>
                <div>
                  <label htmlFor="resend-email" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Adresse email</label>
                  <input id="resend-email" type="email" autoComplete="email" required value={resendEmail} onChange={(event) => setResendEmail(event.target.value)} className={fieldClassName} />
                </div>
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? 'Envoi...' : 'Envoyer le lien'}
                </button>
                <button type="button" onClick={() => { setMode('login'); setErrorMsg(null); }} className="w-full text-center text-sm font-medium text-[#A82E0E] hover:underline">
                  Retour à la connexion
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-4">
                <p className="text-sm leading-relaxed text-[#525C6E]">
                  Choisissez un mot de passe sécurisé. Votre compte sera activé dès la création, sans vérification par email.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nom complet</label>
                    <input id="reg-name" type="text" autoComplete="name" required value={regNomComplet} onChange={(event) => setRegNomComplet(event.target.value)} placeholder="Votre nom complet" className={fieldClassName} />
                  </div>
                  <div>
                    <label htmlFor="reg-id" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Identifiant unique</label>
                    <input id="reg-id" type="text" autoComplete="username" required value={regIdentifiant} onChange={(event) => setRegIdentifiant(event.target.value)} placeholder="ex. aina.rabe" className={fieldClassName} />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Adresse email personnelle</label>
                  <input id="reg-email" type="email" autoComplete="email" required value={regEmailFoyer} onChange={(event) => setRegEmailFoyer(event.target.value)} placeholder="vous@exemple.com" className={fieldClassName} />
                  <p className="mt-1 text-xs text-[#525C6E]">Cette adresse sert de contact et doit être unique.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Mot de passe (12 caractères minimum)</label>
                    <input id="reg-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={regPassword} onChange={(event) => setRegPassword(event.target.value)} className={fieldClassName} />
                  </div>
                  <div>
                    <label htmlFor="reg-password-confirm" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Confirmer le mot de passe</label>
                    <input id="reg-password-confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={regPasswordConfirmation} onChange={(event) => setRegPasswordConfirmation(event.target.value)} className={fieldClassName} />
                  </div>
                </div>
                <div>
                  <label htmlFor="reg-class" className="mb-1.5 block text-sm font-medium text-[#1E2430]">Classe actuelle</label>
                  <select
                    id="reg-class"
                    required
                    value={effectiveClassId}
                    disabled={classesLoading || classes.length === 0}
                    onChange={(event) => setRegClasseId(event.target.value)}
                    className={fieldClassName}
                  >
                    <option value="">
                      {classesLoading ? 'Chargement des classes...' : classes.length === 0 ? 'Aucune classe disponible' : 'Choisissez votre niveau'}
                    </option>
                    {Array.from(
                      classes.reduce((groups, schoolClass) => {
                        const group = groups.get(schoolClass.niveau) ?? [];
                        group.push(schoolClass);
                        groups.set(schoolClass.niveau, group);
                        return groups;
                      }, new Map<string, typeof classes>()),
                    ).map(([level, levelClasses]) => (
                      <optgroup key={level} label={level}>
                        {levelClasses.map((schoolClass) => (
                          <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {classesError ? (
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#A82E0E]">
                      <span>{classesError}</span>
                      <button type="button" onClick={() => void refreshClasses()} className="shrink-0 font-semibold underline">Réessayer</button>
                    </div>
                  ) : classes.length === 0 && !classesLoading ? (
                    <p className="mt-1 text-xs text-[#A82E0E]">Les inscriptions ouvriront après la configuration des classes par l’équipe TeachMe.</p>
                  ) : (
                    <p className="mt-1 text-xs text-[#525C6E]">Sélectionnez votre niveau scolaire afin d’être rattaché à la bonne classe.</p>
                  )}
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#525C6E]">
                  <input type="checkbox" required checked={regConsent} onChange={(event) => setRegConsent(event.target.checked)} className="mt-0.5 accent-[#C43914]" />
                  <span>Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.</span>
                </label>
                <button type="submit" disabled={submitting || classesLoading || classes.length === 0 || !effectiveClassId} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? 'Création du compte...' : 'Créer mon compte'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
