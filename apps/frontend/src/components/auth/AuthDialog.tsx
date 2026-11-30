import type { FormEvent } from 'react';
import type { SchoolClass } from '@teachme/shared';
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
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui';

type LegacyAuthMode = 'login' | 'register' | 'verify' | 'resend';

type Props = {
  open: boolean;
  mode: LegacyAuthMode;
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
  onModeChange: (mode: LegacyAuthMode) => void;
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
  const { open, mode, submitting, error, classes, classesLoading, classesError } = props;
  const levels = Array.from(classes.reduce((groups, schoolClass) => {
    const group = groups.get(schoolClass.niveau) ?? [];
    group.push(schoolClass);
    groups.set(schoolClass.niveau, group);
    return groups;
  }, new Map<string, SchoolClass[]>()));

  const title =
    mode === 'login'
      ? 'Se connecter'
      : mode === 'register'
        ? 'Créer un compte'
        : mode === 'verify'
          ? 'Vérifier votre adresse'
          : 'Recevoir un nouveau code';

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) props.onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-5 sm:max-w-lg sm:p-8">
        <DialogHeader>
          <p className="text-sm font-semibold text-primary">Bienvenue sur TeachMe</p>
          <DialogTitle className="font-display text-2xl font-bold text-foreground">
            {title}
          </DialogTitle>
        </DialogHeader>

        {(mode === 'login' || mode === 'register') && (
          <Tabs
            value={mode}
            onValueChange={(value) => props.onModeChange(value as LegacyAuthMode)}
            className="mt-2"
          >
            <TabsList className="grid h-10 w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="login" className="rounded-lg font-semibold">
                Se connecter
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg font-semibold">
                Créer un compte
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}

        {mode === 'login' ? (
          <form onSubmit={props.onLogin} className="space-y-4">
            <FormField label="Identifiant personnel" htmlFor="auth-login-id">
              <Input
                id="auth-login-id"
                type="text"
                autoComplete="username"
                required
                value={props.loginIdentifiant}
                onChange={(event) => props.onLoginIdChange(event.target.value)}
                placeholder="Votre identifiant"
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
              {submitting ? 'Connexion en cours...' : 'Accéder à TeachMe'}
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => props.onModeChange('verify')}
              className="w-full text-accent-foreground"
            >
              Activer un compte invité avec un code
            </Button>
          </form>
        ) : mode === 'verify' ? (
          <form onSubmit={props.onVerify} className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Saisissez le code à 6 chiffres envoyé par email. Il expire dans 10 minutes.
            </p>
            <FormField label="Adresse email" htmlFor="auth-verify-email">
              <Input
                id="auth-verify-email"
                type="email"
                autoComplete="email"
                required
                value={props.verificationEmail}
                onChange={(event) => props.onVerificationEmailChange(event.target.value)}
              />
            </FormField>
            <FormField label="Code de vérification" htmlFor="auth-verify-code">
              <Input
                id="auth-verify-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={props.verificationCode}
                onChange={(event) => props.onVerificationCodeChange(event.target.value)}
                placeholder="000000"
                className="text-center text-xl font-bold tracking-[0.5em]"
              />
            </FormField>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Si l’ONG vous a invité, choisissez aussi un mot de passe ci-dessous. Sinon, gardez ces champs vides.
            </p>
            <FormField label="Nouveau mot de passe (facultatif)" htmlFor="auth-verify-pw">
              <Input
                id="auth-verify-pw"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                value={props.verificationPassword}
                onChange={(event) => props.onVerificationPasswordChange(event.target.value)}
              />
            </FormField>
            <FormField label="Confirmer le mot de passe" htmlFor="auth-verify-pw-confirm">
              <Input
                id="auth-verify-pw-confirm"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                value={props.verificationPasswordConfirmation}
                onChange={(event) => props.onVerificationConfirmationChange(event.target.value)}
              />
            </FormField>
            <Button type="submit" size="lg" disabled={submitting} className="w-full font-semibold">
              {submitting ? 'Vérification...' : 'Vérifier et activer mon compte'}
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={props.onResendEmailStart}
              className="w-full text-accent-foreground"
            >
              Code non reçu ou expiré ? Renvoyer un code
            </Button>
          </form>
        ) : mode === 'resend' ? (
          <form onSubmit={props.onResend} className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Saisissez l’adresse email utilisée lors de l’inscription pour recevoir un nouveau code.
            </p>
            <FormField label="Adresse email" htmlFor="auth-resend-email">
              <Input
                id="auth-resend-email"
                type="email"
                autoComplete="email"
                required
                value={props.resendEmail}
                onChange={(event) => props.onResendEmailChange(event.target.value)}
              />
            </FormField>
            <Button type="submit" size="lg" disabled={submitting} className="w-full font-semibold">
              {submitting ? 'Envoi...' : 'Envoyer le code'}
            </Button>
            <Button
              type="button"
              variant="link"
              onClick={() => props.onModeChange('login')}
              className="w-full text-accent-foreground"
            >
              Retour à la connexion
            </Button>
          </form>
        ) : (
          <form onSubmit={props.onRegister} className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Votre compte est activé dès l’inscription pour accéder immédiatement à votre classe et aux ressources TeachMe.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Nom complet" htmlFor="auth-reg-name">
                <Input
                  id="auth-reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={props.regNomComplet}
                  onChange={(event) => props.onRegisterNameChange(event.target.value)}
                  placeholder="Votre nom complet"
                />
              </FormField>
              <FormField label="Identifiant unique" htmlFor="auth-reg-id">
                <Input
                  id="auth-reg-id"
                  type="text"
                  autoComplete="username"
                  required
                  value={props.regIdentifiant}
                  onChange={(event) => props.onRegisterIdChange(event.target.value)}
                  placeholder="ex. aina.rabe"
                />
              </FormField>
            </div>
            <FormField
              label="Adresse email personnelle"
              htmlFor="auth-reg-email"
              hint="Cette adresse sert de contact et doit être unique."
            >
              <Input
                id="auth-reg-email"
                type="email"
                autoComplete="email"
                required
                value={props.regEmailFoyer}
                onChange={(event) => props.onRegisterEmailChange(event.target.value)}
                placeholder="vous@exemple.com"
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Mot de passe (12 caractères min.)" htmlFor="auth-reg-pw">
                <Input
                  id="auth-reg-pw"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={props.regPassword}
                  onChange={(event) => props.onRegisterPasswordChange(event.target.value)}
                />
              </FormField>
              <FormField label="Confirmer le mot de passe" htmlFor="auth-reg-pw-confirm">
                <Input
                  id="auth-reg-pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={props.regPasswordConfirmation}
                  onChange={(event) => props.onRegisterConfirmationChange(event.target.value)}
                />
              </FormField>
            </div>
            <FormField
              label="Classe actuelle"
              htmlFor="auth-reg-class"
              hint={
                classesError ? (
                  <span className="flex items-center justify-between gap-2 text-accent-foreground">
                    <span>{classesError}</span>
                    <button type="button" onClick={props.onRetryClasses} className="shrink-0 font-semibold underline">
                      Réessayer
                    </button>
                  </span>
                ) : classes.length === 0 && !classesLoading ? (
                  <span className="text-accent-foreground">
                    Les inscriptions ouvriront après la configuration des classes par l’équipe TeachMe.
                  </span>
                ) : (
                  'Sélectionnez votre niveau scolaire afin d’être rattaché à la bonne classe.'
                )
              }
            >
              <NativeSelect
                id="auth-reg-class"
                required
                value={props.regClasseId}
                disabled={classesLoading || classes.length === 0}
                onChange={(event) => props.onRegisterClassChange(event.target.value)}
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
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <Checkbox
                checked={props.regConsent}
                onCheckedChange={(checked) => props.onConsentChange(Boolean(checked))}
                className="mt-0.5"
              />
              <span>
                Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.
              </span>
            </label>
            <Button
              type="submit"
              size="lg"
              disabled={submitting || classesLoading || classes.length === 0 || !props.regClasseId}
              className="w-full font-semibold"
            >
              {submitting ? 'Création du compte...' : 'Créer mon compte'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
