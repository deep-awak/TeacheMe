import type { FormEvent } from 'react';
import type { SchoolClass } from '@teachme/shared';
import type { AuthMode } from '@/types/navigation';
import type { GoogleSetupProfile } from '@/components/auth/useAuthActions';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  FeedbackAlert,
  FormField,
  Input,
  NativeSelect,
} from '@/components/ui';

type LegacyAuthMode = 'login' | 'register' | 'verify' | 'resend';

type Props = {
  open: boolean;
  mode: LegacyAuthMode;
  submitting: boolean;
  error: string | null;
  info: string | null;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
  loginIdentifiant: string;
  loginPassword: string;
  googleProfile: GoogleSetupProfile | null;
  hasPendingGoogleSetup: boolean;
  setupNomComplet: string;
  setupClasseId: string;
  setupPassword: string;
  setupPasswordConfirmation: string;
  setupConsent: boolean;
  onClose: () => void;
  onModeChange: (mode: LegacyAuthMode) => void;
  onLoginIdChange: (value: string) => void;
  onLoginPasswordChange: (value: string) => void;
  onSetupNameChange: (value: string) => void;
  onSetupClassChange: (value: string) => void;
  onSetupPasswordChange: (value: string) => void;
  onSetupConfirmationChange: (value: string) => void;
  onSetupConsentChange: (value: boolean) => void;
  onRetryClasses: () => void;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onGoogleAuth: (intent: 'login' | 'register') => void;
  onStartPendingGoogleSetup: () => void;
  onGoogleSetup: (event: FormEvent<HTMLFormElement>) => void;
};

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function AuthDialog(props: Props) {
  const { open, mode, submitting, error, info, classes, classesLoading, classesError, googleProfile } = props;
  const levels = Array.from(classes.reduce((groups, schoolClass) => {
    const group = groups.get(schoolClass.niveau) ?? [];
    group.push(schoolClass);
    groups.set(schoolClass.niveau, group);
    return groups;
  }, new Map<string, SchoolClass[]>()));

  const title =
    mode === 'google-setup'
      ? 'Choisissez votre mot de passe'
      : mode === 'first-login'
        ? 'Validez votre compte'
        : mode === 'register'
          ? 'Créer un compte'
          : 'Se connecter';

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) props.onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-5 sm:max-w-lg sm:p-8">
        <DialogHeader>
          <p className="text-sm font-semibold text-primary">Bienvenue sur TeachMe</p>
          <DialogTitle className="font-display text-2xl font-bold text-foreground">
            {title}
          </DialogTitle>
        </DialogHeader>

        {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}
        {info && <FeedbackAlert tone="info">{info}</FeedbackAlert>}

        {mode === 'google-setup' ? (
          <form onSubmit={props.onGoogleSetup} className="space-y-4">
            <div className="rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm">
              <p className="font-semibold text-foreground">{googleProfile?.name}</p>
              <p className="text-xs text-muted-foreground">{googleProfile?.email}</p>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Choisissez un mot de passe sécurisé pour votre compte. Lors de votre prochaine connexion, saisissez votre adresse email et ce mot de passe afin de valider définitivement votre accès.
            </p>

            {!googleProfile?.isExistingAccount && (
              <>
                <FormField label="Nom complet" htmlFor="auth-setup-name">
                  <Input
                    id="auth-setup-name"
                    type="text"
                    autoComplete="name"
                    required
                    value={props.setupNomComplet}
                    onChange={(event) => props.onSetupNameChange(event.target.value)}
                    placeholder="Votre nom complet"
                  />
                </FormField>
                <FormField
                  label="Classe actuelle"
                  htmlFor="auth-setup-class"
                  hint={
                    classesError ? (
                      <span className="flex items-center justify-between gap-2 text-accent-foreground">
                        <span>{classesError}</span>
                        <button type="button" onClick={props.onRetryClasses} className="shrink-0 font-semibold underline">
                          Réessayer
                        </button>
                      </span>
                    ) : (
                      'Sélectionnez votre niveau scolaire afin d’accéder aux cours de votre classe.'
                    )
                  }
                >
                  <NativeSelect
                    id="auth-setup-class"
                    required
                    value={props.setupClasseId}
                    disabled={classesLoading || classes.length === 0}
                    onChange={(event) => props.onSetupClassChange(event.target.value)}
                  >
                    <option value="">
                      {classesLoading
                        ? 'Chargement des classes...'
                        : classes.length === 0
                          ? 'Aucune classe disponible'
                          : 'Choisissez votre niveau'}
                    </option>
                    {levels.map(([level, levelClasses]) => (
                      <optgroup key={level} label={level}>
                        {levelClasses.map((schoolClass) => (
                          <option key={schoolClass.id} value={schoolClass.id}>
                            {schoolClass.nom}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </NativeSelect>
                </FormField>
              </>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Mot de passe (12 caractères min.)" htmlFor="auth-setup-pw">
                <Input
                  id="auth-setup-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={props.setupPassword}
                  onChange={(event) => props.onSetupPasswordChange(event.target.value)}
                />
              </FormField>
              <FormField label="Confirmer le mot de passe" htmlFor="auth-setup-pw-confirm">
                <Input
                  id="auth-setup-pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={props.setupPasswordConfirmation}
                  onChange={(event) => props.onSetupConfirmationChange(event.target.value)}
                />
              </FormField>
            </div>

            {!googleProfile?.isExistingAccount && (
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
                <Checkbox
                  checked={props.setupConsent}
                  onCheckedChange={(checked) => props.onSetupConsentChange(Boolean(checked))}
                  className="mt-0.5"
                />
                <span>
                  Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.
                </span>
              </label>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={submitting || (!googleProfile?.isExistingAccount && (classesLoading || classes.length === 0))}
              className="w-full font-semibold"
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer mon mot de passe'}
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => props.onModeChange('login')}
              className="w-full text-accent-foreground"
            >
              Revenir à la connexion
            </Button>
          </form>
        ) : mode === 'register' ? (
          <div className="space-y-5">
            {props.hasPendingGoogleSetup && googleProfile ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm">
                  <p className="font-semibold text-foreground">{googleProfile.name}</p>
                  <p className="text-xs text-muted-foreground">{googleProfile.email}</p>
                </div>
                <Button
                  type="button"
                  size="lg"
                  disabled={submitting}
                  onClick={props.onStartPendingGoogleSetup}
                  className="w-full font-semibold"
                >
                  Créer un compte avec {googleProfile.email}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={submitting}
                  onClick={() => props.onGoogleAuth('register')}
                  className="w-full gap-2.5 rounded-xl border-border bg-background font-semibold hover:bg-muted/60"
                >
                  <GoogleMark />
                  <span>{submitting ? 'Connexion Google en cours...' : 'Utiliser un autre compte Google'}</span>
                </Button>
              </div>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={submitting}
                  onClick={() => props.onGoogleAuth('register')}
                  className="w-full gap-2.5 rounded-xl border-border bg-background font-semibold hover:bg-muted/60"
                >
                  <GoogleMark />
                  <span>{submitting ? 'Connexion Google en cours...' : 'Continuer avec Google'}</span>
                </Button>
                <p className="text-center text-xs leading-relaxed text-muted-foreground">
                  Inscrivez-vous avec votre compte Google, choisissez votre mot de passe, puis validez votre compte lors de votre première connexion.
                </p>
              </>
            )}

            <div className="border-t border-border pt-4 text-center">
              <Button
                type="button"
                variant="link"
                onClick={() => props.onModeChange('login')}
                className="text-accent-foreground"
              >
                Vous avez déjà un compte ? Se connecter
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {mode !== 'first-login' && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={submitting}
                  onClick={() => props.onGoogleAuth('login')}
                  className="w-full gap-2.5 rounded-xl border-border bg-background font-semibold hover:bg-muted/60"
                >
                  <GoogleMark />
                  <span>{submitting ? 'Connexion Google en cours...' : 'Continuer avec Google'}</span>
                </Button>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-border" />
                  <span className="mx-3 shrink text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    ou par email et mot de passe
                  </span>
                  <div className="flex-grow border-t border-border" />
                </div>
              </>
            )}

            <form onSubmit={props.onLogin} className="space-y-4">
              <FormField label="Adresse email ou identifiant" htmlFor="auth-login-id">
                <Input
                  id="auth-login-id"
                  type="text"
                  autoComplete="username email"
                  required
                  value={props.loginIdentifiant}
                  onChange={(event) => props.onLoginIdChange(event.target.value)}
                  placeholder="vous@gmail.com"
                />
              </FormField>
              <FormField label="Mot de passe" htmlFor="auth-login-password">
                <Input
                  id="auth-login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={props.loginPassword}
                  onChange={(event) => props.onLoginPasswordChange(event.target.value)}
                  placeholder="Votre mot de passe"
                />
              </FormField>
              <Button type="submit" size="lg" disabled={submitting} className="w-full font-semibold">
                {submitting
                  ? 'Connexion en cours...'
                  : mode === 'first-login'
                    ? 'Valider mon compte et me connecter'
                    : 'Se connecter'}
              </Button>
              {mode === 'first-login' ? (
                <Button
                  type="button"
                  variant="link"
                  onClick={() => props.onModeChange('login')}
                  className="w-full text-accent-foreground"
                >
                  Utiliser un autre compte Google
                </Button>
              ) : (
                <div className="border-t border-border pt-2 text-center">
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => props.onModeChange('register')}
                    className="text-accent-foreground"
                  >
                    Pas encore de compte ? Créer un compte
                  </Button>
                </div>
              )}
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
