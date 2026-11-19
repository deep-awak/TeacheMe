import type { FormEvent, RefObject } from 'react';
import { X } from 'lucide-react';
import type { SchoolClass } from '@teachme/shared';
import type { AuthMode } from '@/components/auth/PublicPages';

const fieldClassName = 'w-full rounded-xl border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1E2430] outline-none transition focus:border-[#C43914] focus:bg-white focus:ring-2 focus:ring-[#C43914]/10';

type Props = {
  dialogRef: RefObject<HTMLElement | null>;
  mode: AuthMode;
  submitting: boolean;
  error: string | null;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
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
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
  onLoginIdChange: (value: string) => void;
  onLoginPasswordChange: (value: string) => void;
  onRegisterIdChange: (value: string) => void;
  onRegisterEmailChange: (value: string) => void;
  onRegisterNameChange: (value: string) => void;
  onRegisterClassChange: (value: string) => void;
  onRegisterPasswordChange: (value: string) => void;
  onRegisterConfirmationChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onVerificationEmailChange: (value: string) => void;
  onVerificationCodeChange: (value: string) => void;
  onVerificationPasswordChange: (value: string) => void;
  onVerificationConfirmationChange: (value: string) => void;
  onResendEmailChange: (value: string) => void;
  onResendEmailStart: () => void;
  onRetryClasses: () => void;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onRegister: (event: FormEvent<HTMLFormElement>) => void;
  onVerify: (event: FormEvent<HTMLFormElement>) => void;
  onResend: (event: FormEvent<HTMLFormElement>) => void;
};

export function AuthDialog(props: Props) {
  const { mode, submitting, error, classes, classesLoading, classesError } = props;
  const levels = Array.from(classes.reduce((groups, schoolClass) => {
    const group = groups.get(schoolClass.niveau) ?? [];
    group.push(schoolClass);
    groups.set(schoolClass.niveau, group);
    return groups;
  }, new Map<string, SchoolClass[]>()));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1E2430]/65 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) props.onClose(); }}>
      <section ref={props.dialogRef} role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title" className="my-auto w-full max-w-lg rounded-3xl border border-white/50 bg-white p-5 shadow-2xl shadow-black/20 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-sm font-semibold text-[#C43914]">Bienvenue sur TeachMe</p><h2 id="auth-dialog-title" className="mt-1 font-display text-2xl font-bold text-[#1E2430]">{mode === 'login' ? 'Se connecter' : mode === 'register' ? 'Créer un compte' : mode === 'verify' ? 'Vérifier votre adresse' : 'Recevoir un nouveau code'}</h2></div>
          <button type="button" onClick={props.onClose} aria-label="Fermer la fenêtre" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#525C6E] transition hover:bg-[#F3F1ED] hover:text-[#1E2430] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C43914]"><X className="h-5 w-5" /></button>
        </div>
        {(mode === 'login' || mode === 'register') && (
          <div className="mt-6 flex rounded-xl bg-[#F3F1ED] p-1">
            {(['login', 'register'] as const).map((value) => <button key={value} type="button" onClick={() => props.onModeChange(value)} aria-pressed={mode === value} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${mode === value ? 'bg-white text-[#1E2430] shadow-sm' : 'text-[#525C6E] hover:text-[#1E2430]'}`}>{value === 'login' ? 'Se connecter' : 'Créer un compte'}</button>)}
          </div>
        )}
        {error && <div role="alert" className="mt-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">{error}</div>}
        {mode === 'login' ? (
          <form onSubmit={props.onLogin} className="mt-5 space-y-4">
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Identifiant personnel</span><input type="text" autoComplete="username" required value={props.loginIdentifiant} onChange={(event) => props.onLoginIdChange(event.target.value)} placeholder="Votre identifiant" className={fieldClassName} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Mot de passe</span><input type="password" autoComplete="current-password" required value={props.loginPassword} onChange={(event) => props.onLoginPasswordChange(event.target.value)} placeholder="Votre mot de passe" className={fieldClassName} /></label>
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Connexion en cours...' : 'Accéder à TeachMe'}</button>
            <button type="button" onClick={props.onResendEmailStart} className="w-full text-center text-sm font-medium text-[#A82E0E] hover:underline">Renvoyer le code de vérification</button>
          </form>
        ) : mode === 'verify' ? (
          <form onSubmit={props.onVerify} className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#525C6E]">Saisissez le code à 6 chiffres envoyé par email. Il expire dans 10 minutes.</p>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Adresse email</span><input type="email" autoComplete="email" required value={props.verificationEmail} onChange={(event) => props.onVerificationEmailChange(event.target.value)} className={fieldClassName} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Code de vérification</span><input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={props.verificationCode} onChange={(event) => props.onVerificationCodeChange(event.target.value)} placeholder="000000" className={`${fieldClassName} text-center text-xl font-bold tracking-[0.5em]`} /></label>
            <p className="text-xs leading-relaxed text-[#525C6E]">Si l’ONG vous a invité, choisissez aussi un mot de passe ci-dessous. Sinon, gardez ces champs vides.</p>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nouveau mot de passe (facultatif)</span><input type="password" autoComplete="new-password" minLength={12} maxLength={128} value={props.verificationPassword} onChange={(event) => props.onVerificationPasswordChange(event.target.value)} className={fieldClassName} /></label>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Confirmer le mot de passe</span><input type="password" autoComplete="new-password" minLength={12} maxLength={128} value={props.verificationPasswordConfirmation} onChange={(event) => props.onVerificationConfirmationChange(event.target.value)} className={fieldClassName} /></label>
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Vérification...' : 'Vérifier et activer mon compte'}</button>
            <button type="button" onClick={props.onResendEmailStart} className="w-full text-center text-sm font-medium text-[#A82E0E] hover:underline">Code non reçu ou expiré ? Renvoyer un code</button>
          </form>
        ) : mode === 'resend' ? (
          <form onSubmit={props.onResend} className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#525C6E]">Saisissez l’adresse email utilisée lors de l’inscription pour recevoir un nouveau code.</p>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Adresse email</span><input type="email" autoComplete="email" required value={props.resendEmail} onChange={(event) => props.onResendEmailChange(event.target.value)} className={fieldClassName} /></label>
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Envoi...' : 'Envoyer le code'}</button>
            <button type="button" onClick={() => props.onModeChange('login')} className="w-full text-center text-sm font-medium text-[#A82E0E] hover:underline">Retour à la connexion</button>
          </form>
        ) : (
          <form onSubmit={props.onRegister} className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#525C6E]">Un code à 6 chiffres sera envoyé par email. Votre compte sera activé après sa vérification.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nom complet</span><input type="text" autoComplete="name" required value={props.regNomComplet} onChange={(event) => props.onRegisterNameChange(event.target.value)} placeholder="Votre nom complet" className={fieldClassName} /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Identifiant unique</span><input type="text" autoComplete="username" required value={props.regIdentifiant} onChange={(event) => props.onRegisterIdChange(event.target.value)} placeholder="ex. aina.rabe" className={fieldClassName} /></label>
            </div>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Adresse email personnelle</span><input type="email" autoComplete="email" required value={props.regEmailFoyer} onChange={(event) => props.onRegisterEmailChange(event.target.value)} placeholder="vous@exemple.com" className={fieldClassName} /><span className="mt-1 block text-xs text-[#525C6E]">Cette adresse sert de contact et doit être unique.</span></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Mot de passe (12 caractères minimum)</span><input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={props.regPassword} onChange={(event) => props.onRegisterPasswordChange(event.target.value)} className={fieldClassName} /></label>
              <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Confirmer le mot de passe</span><input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={props.regPasswordConfirmation} onChange={(event) => props.onRegisterConfirmationChange(event.target.value)} className={fieldClassName} /></label>
            </div>
            <label className="block"><span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Classe actuelle</span><select required value={props.regClasseId} disabled={classesLoading || classes.length === 0} onChange={(event) => props.onRegisterClassChange(event.target.value)} className={fieldClassName}>
              <option value="">{classesLoading ? 'Chargement des classes...' : classes.length === 0 ? 'Aucune classe disponible' : 'Choisissez votre niveau'}</option>
              {levels.map(([level, levelClasses]) => <optgroup key={level} label={level}>{levelClasses.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom}</option>)}</optgroup>)}
            </select>
            {classesError ? <span className="mt-1 flex items-center justify-between gap-2 text-xs text-[#A82E0E]"><span>{classesError}</span><button type="button" onClick={props.onRetryClasses} className="shrink-0 font-semibold underline">Réessayer</button></span> : classes.length === 0 && !classesLoading ? <span className="mt-1 block text-xs text-[#A82E0E]">Les inscriptions ouvriront après la configuration des classes par l’équipe TeachMe.</span> : <span className="mt-1 block text-xs text-[#525C6E]">Sélectionnez votre niveau scolaire afin d’être rattaché à la bonne classe.</span>}
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#525C6E]"><input type="checkbox" required checked={props.regConsent} onChange={(event) => props.onConsentChange(event.target.checked)} className="mt-0.5 accent-[#C43914]" /><span>Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.</span></label>
            <button type="submit" disabled={submitting || classesLoading || classes.length === 0 || !props.regClasseId} className="w-full rounded-xl bg-[#C43914] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Création du compte...' : 'Créer mon compte'}</button>
          </form>
        )}
      </section>
    </div>
  );
}
