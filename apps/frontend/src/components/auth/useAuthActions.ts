import type { FormEvent } from 'react';
import type { PublicUser } from '@teachme/shared';
import {
  LoginSchema, RegisterSchema, ResendVerificationSchema, VerifyEmailSchema,
} from '@teachme/shared';
import { HttpApiError, type HttpClient } from '@/lib/httpClient';
import type { AuthMode } from '@/components/auth/PublicPages';

type Props = {
  http: HttpClient;
  setUser: (user: PublicUser | null) => void;
  notify: (message: string, tone?: 'success' | 'error' | 'info') => void;
  setSubmitting: (value: boolean) => void;
  setError: (message: string | null) => void;
  setMode: (mode: AuthMode) => void;
  loginIdentifiant: string;
  loginPassword: string;
  regIdentifiant: string;
  regEmailFoyer: string;
  regNomComplet: string;
  regClasseId: string;
  regPassword: string;
  regPasswordConfirmation: string;
  regConsent: boolean;
  verificationEmail: string;
  verificationCode: string;
  verificationPassword: string;
  verificationPasswordConfirmation: string;
  resendEmail: string;
  setVerificationEmail: (email: string) => void;
  setVerificationCode: (code: string) => void;
};

export function useAuthActions(props: Props) {
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setError(null);
    const parsed = LoginSchema.safeParse({ identifiant: props.loginIdentifiant, password: props.loginPassword });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Champs invalides.');
      return;
    }
    props.setSubmitting(true);
    try {
      const response = await props.http.login(parsed.data);
      props.setUser(response.user);
      props.notify(`Bienvenue, ${response.user.nomComplet}`, 'success');
    } catch (error) {
      props.setError(error instanceof HttpApiError ? error.message : 'Connexion impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };
  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setError(null);
    const parsed = RegisterSchema.safeParse({
      identifiant: props.regIdentifiant,
      emailFoyer: props.regEmailFoyer,
      nomComplet: props.regNomComplet,
      classeId: props.regClasseId,
      password: props.regPassword,
      confirmationMotDePasse: props.regPasswordConfirmation,
      consentementMineur: props.regConsent,
    });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.');
      return;
    }
    props.setSubmitting(true);
    try {
      const response = await props.http.register(parsed.data);
      if (response.verificationRequired === false || response.user.emailVerificationRequired === false) {
        props.setUser(response.user);
        props.notify(response.message, 'success');
        return;
      }
      props.setVerificationEmail(parsed.data.emailFoyer);
      props.setVerificationCode('');
      props.setMode('verify');
      props.notify(response.message, 'success');
    } catch (error) {
      if (error instanceof HttpApiError && error.status === 503) {
        props.setVerificationEmail(parsed.data.emailFoyer);
        props.setVerificationCode('');
        props.setMode('verify');
      }
      props.setError(error instanceof HttpApiError ? error.message : 'Inscription impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };
  const handleVerifyEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setError(null);
    if (props.verificationPassword !== props.verificationPasswordConfirmation) {
      props.setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    const parsed = VerifyEmailSchema.safeParse({
      email: props.verificationEmail,
      code: props.verificationCode,
      ...(props.verificationPassword ? { password: props.verificationPassword } : {}),
    });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Lien ou mot de passe invalide.');
      return;
    }
    props.setSubmitting(true);
    try {
      const response = await props.http.verifyEmail(parsed.data);
      props.setUser(response.user);
      props.notify(`Adresse vérifiée. Bienvenue, ${response.user.nomComplet}.`, 'success');
    } catch (error) {
      props.setError(error instanceof HttpApiError ? error.message : 'Vérification impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };
  const handleResendVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    props.setError(null);
    const parsed = ResendVerificationSchema.safeParse({ email: props.resendEmail });
    if (!parsed.success) {
      props.setError(parsed.error.issues[0]?.message ?? 'Adresse email invalide.');
      return;
    }
    props.setSubmitting(true);
    try {
      const response = await props.http.resendVerification(parsed.data.email);
      if (response.verificationRequired === false) {
        props.notify(response.message, 'info');
        props.setMode('login');
        return;
      }
      props.setVerificationEmail(parsed.data.email);
      props.setVerificationCode('');
      props.notify(response.message, 'success');
      props.setMode('verify');
    } catch (error) {
      props.setError(error instanceof HttpApiError ? error.message : 'Envoi impossible.');
    } finally {
      props.setSubmitting(false);
    }
  };
  return { handleLogin, handleRegister, handleVerifyEmail, handleResendVerification };
}
