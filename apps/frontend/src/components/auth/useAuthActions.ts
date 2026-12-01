import type { FormEvent } from 'react';
import type { PublicUser } from '@teachme/shared';
import { GooglePasswordSetupSchema, LoginSchema } from '@teachme/shared';
import { HttpApiError, type HttpClient } from '@/lib/httpClient';
import type { AuthMode } from '@/types/navigation';

export type GoogleSetupProfile = {
  email: string;
  name: string;
  isExistingAccount: boolean;
};

type GooglePopupEventData =
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'SIGNED_IN' }
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'NEEDS_FIRST_PASSWORD_LOGIN'; email: string }
  | {
      type: 'TEACHME_GOOGLE_AUTH';
      status: 'ACCOUNT_NOT_FOUND';
      email: string;
      name: string;
      setupToken: string;
    }
  | {
      type: 'TEACHME_GOOGLE_AUTH';
      status: 'NEEDS_PASSWORD_SETUP';
      setupToken: string;
      profile: GoogleSetupProfile;
    }
  | { type: 'TEACHME_GOOGLE_AUTH'; status: 'ERROR'; message: string };

type Props = {
  http: HttpClient;
  setSubmitting: (value: boolean) => void;
  setError: (message: string | null) => void;
  setInfo: (message: string | null) => void;
  setMode: (mode: AuthMode) => void;
  setLoginIdentifiant: (value: string) => void;
  setLoginPassword: (value: string) => void;
  setSetupToken: (value: string) => void;
  setGoogleProfile: (profile: GoogleSetupProfile | null) => void;
  setSetupNomComplet: (value: string) => void;
  setSetupPassword: (value: string) => void;
  setSetupPasswordConfirmation: (value: string) => void;
  loginIdentifiant: string;
  loginPassword: string;
  setupToken: string;
  googleProfile: GoogleSetupProfile | null;
  setupNomComplet: string;
  setupClasseId: string;
  setupPassword: string;
  setupPasswordConfirmation: string;
  setupConsent: boolean;
};

export function useAuthActions(props: Props) {
  const handleGoogleLogin = async (
    mode: AuthMode,
    registration?: { nomComplet: string; classeId: string; consentementMineur: boolean },
  ) => {
    props.setError(null);
    const parsed = LoginSchema.safeParse({
      identifiant: props.loginIdentifiant,
      password: props.loginPassword,
    });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Champs invalides.');
      return;
    }
    props.setSubmitting(true);
    try {
      const response = await props.http.login(parsed.data);
      props.setUser(response.user);
      props.notify(
        response.accountJustValidated
          ? `Compte validé ! Bienvenue, ${response.user.nomComplet}.`
          : `Bienvenue, ${response.user.nomComplet}`,
        'success',
      );
    } catch (error) {
      if (error instanceof HttpApiError && error.code === 'ACCOUNT_NOT_FOUND') {
        props.setSetupToken('');
        props.setGoogleProfile(null);
        props.setMode('register');
        props.setInfo(error.message);
        return;
      }
      props.setError(error instanceof HttpApiError ? error.message : 'Connexion impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };

  const handleGoogleAuth = async (intent: 'login' | 'register' = 'login') => {
    props.setError(null);
    props.setInfo(null);
    props.setSubmitting(true);
    try {
      const { url } = await props.http.getGoogleAuthUrl(intent);
      const width = 520;
      const height = 640;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
      const popup = window.open(
        url,
        'teachme_google_auth',
        `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`,
      );
      if (!popup) {
        props.setError('Autorisez l’ouverture des fenêtres pop-up pour continuer avec Google.');
        props.setSubmitting(false);
        return;
      }

      const cleanup = () => {
        window.removeEventListener('message', onMessage);
        window.clearInterval(closedCheck);
      };

      const onMessage = async (event: MessageEvent<unknown>) => {
        if (event.origin !== window.location.origin) return;
        const data = event.data as Partial<GooglePopupEventData> | null;
        if (!data || data.type !== 'TEACHME_GOOGLE_AUTH') return;
        cleanup();
        try {
          if (data.status === 'SIGNED_IN') {
            const me = await props.http.me();
            props.setUser(me.user);
            props.notify(`Bienvenue, ${me.user.nomComplet}`, 'success');
            return;
          }
          if (data.status === 'NEEDS_FIRST_PASSWORD_LOGIN') {
            props.setLoginIdentifiant(data.email ?? '');
            props.setLoginPassword('');
            props.setMode('first-login');
            props.setInfo(
              'Votre mot de passe est déjà enregistré. Saisissez votre email et ce mot de passe pour valider définitivement votre compte.',
            );
            return;
          }
          if (data.status === 'ACCOUNT_NOT_FOUND' && data.setupToken && data.email) {
            const displayName = data.name ?? data.email;
            props.setSetupToken(data.setupToken);
            props.setGoogleProfile({
              email: data.email,
              name: displayName,
              isExistingAccount: false,
            });
            props.setSetupNomComplet(displayName);
            props.setMode('register');
            props.setInfo(
              `Aucun compte n’est encore lié à l’adresse ${data.email}. Créez votre compte ci-dessous pour vous inscrire.`,
            );
            return;
          }
          if (data.status === 'NEEDS_PASSWORD_SETUP' && data.setupToken && data.profile) {
            props.setSetupToken(data.setupToken);
            props.setGoogleProfile(data.profile);
            props.setSetupNomComplet(data.profile.name);
            props.setSetupPassword('');
            props.setSetupPasswordConfirmation('');
            props.setMode('google-setup');
            return;
          }
          if (data.status === 'ERROR') {
            props.setError(data.message ?? 'Connexion Google impossible.');
          }
        } catch (err) {
          props.setError(err instanceof HttpApiError ? err.message : 'Connexion Google impossible.');
        } finally {
          props.setSubmitting(false);
        }
      };

      window.addEventListener('message', onMessage);
      const closedCheck = window.setInterval(() => {
        if (popup.closed) {
          cleanup();
          props.setSubmitting(false);
        }
      }, 400);
    } catch (error) {
      props.setError(error instanceof HttpApiError ? error.message : 'Connexion Google indisponible.');
      props.setSubmitting(false);
      props.setError(error instanceof HttpApiError ? error.message : 'Connexion Google impossible.');
    }
  };

  const handleGooglePasswordSetup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setError(null);
    const isExisting = Boolean(props.googleProfile?.isExistingAccount);
    if (!isExisting && !props.setupClasseId) {
      props.setError('Veuillez choisir votre classe.');
      return;
    }
    if (!isExisting && !props.setupConsent) {
      props.setError('Le consentement parental ou personnel est requis.');
      return;
    }
    const parsed = GooglePasswordSetupSchema.safeParse({
      setupToken: props.setupToken,
      password: props.setupPassword,
      confirmationMotDePasse: props.setupPasswordConfirmation,
      ...(isExisting ? {} : {
        classeId: props.setupClasseId,
        nomComplet: props.setupNomComplet,
        consentementMineur: props.setupConsent,
      }),
    });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.');
      return;
    }

    props.setSubmitting(true);
    try {
      const response = await props.http.setupGooglePassword(parsed.data);
      props.setLoginIdentifiant(response.email);
      props.setLoginPassword('');
      props.setSetupToken('');
      props.setGoogleProfile(null);
      props.setMode('first-login');
      props.setInfo(response.message);
      props.notify('Mot de passe enregistré. Connectez-vous pour valider votre compte.', 'success');
    } catch (error) {
      props.setError(error instanceof HttpApiError ? error.message : 'Enregistrement du mot de passe impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };

  return { handleLogin, handleGoogleAuth, handleGooglePasswordSetup };
}
