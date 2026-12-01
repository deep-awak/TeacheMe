import type { SchoolClass } from '@teachme/shared';
import type { AuthMode } from '@/types/navigation';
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

type Props = {
  open: boolean;
  mode: AuthMode;
  submitting: boolean;
  error: string | null;
  classes: SchoolClass[];
  classesLoading: boolean;
  classesError: string | null;
  fullName: string;
  classId: string;
  guardianConsent: boolean;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
  onFullNameChange: (value: string) => void;
  onClassChange: (value: string) => void;
  onGuardianConsentChange: (value: boolean) => void;
  onRetryClasses: () => void;
  onGoogleLogin: (mode: AuthMode) => void;
};

export function GoogleAuthDialog(props: Props) {
  const { open, mode, submitting, error, classes, classesLoading } = props;
  const registrationReady = props.fullName.trim().length >= 2
    && Boolean(props.classId)
    && props.guardianConsent
    && !classesLoading;

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) props.onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-5 sm:max-w-lg sm:p-8">
        <DialogHeader>
          <p className="text-sm font-semibold text-primary">Bienvenue sur TeachMe</p>
          <DialogTitle className="font-display text-2xl font-bold text-foreground">
            {mode === 'login' ? 'Se connecter' : 'Créer un compte'}
          </DialogTitle>
        </DialogHeader>

        <Tabs
          value={mode}
          onValueChange={(value) => props.onModeChange(value as AuthMode)}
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

        {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}

        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {mode === 'login'
              ? 'Connectez-vous avec le compte Google associé à votre profil TeachMe.'
              : 'Les nouveaux comptes élèves sont créés en attente de validation par l’ONG.'}
          </p>
          {mode === 'register' && (
            <div className="space-y-4">
              <FormField label="Nom complet" htmlFor="google-registration-name">
                <Input
                  id="google-registration-name"
                  type="text"
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                  value={props.fullName}
                  onChange={(event) => props.onFullNameChange(event.target.value)}
                  placeholder="Votre nom complet"
                />
              </FormField>
              <FormField
                label="Classe actuelle"
                htmlFor="google-registration-class"
                hint={props.classesError ? (
                  <span className="flex items-center justify-between gap-2 text-accent-foreground">
                    <span>{props.classesError}</span>
                    <button type="button" onClick={props.onRetryClasses} className="shrink-0 font-semibold underline">
                      Réessayer
                    </button>
                  </span>
                ) : classes.length === 0 && !classesLoading ? (
                  <span className="text-accent-foreground">
                    Les inscriptions ouvriront après la configuration des classes par l’équipe TeachMe.
                  </span>
                ) : 'Sélectionnez votre niveau scolaire afin d’être rattaché à la bonne classe.'}
              >
                <NativeSelect
                  id="google-registration-class"
                  required
                  value={props.classId}
                  disabled={classesLoading || classes.length === 0}
                  onChange={(event) => props.onClassChange(event.target.value)}
                >
                  <option value="">
                    {classesLoading ? 'Chargement des classes...' : classes.length === 0 ? 'Aucune classe disponible' : 'Choisissez votre niveau'}
                  </option>
                  {classes.map((schoolClass) => (
                    <option key={schoolClass.id} value={schoolClass.id}>
                      {schoolClass.nom} — {schoolClass.niveau}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
                <Checkbox
                  checked={props.guardianConsent}
                  onCheckedChange={(checked) => props.onGuardianConsentChange(Boolean(checked))}
                  className="mt-0.5"
                />
                <span>
                  Je confirme avoir l’accord de mon représentant légal ou être majeur, et j’accepte le traitement de mes données pédagogiques par l’ONG.
                </span>
              </label>
            </div>
          )}
          <Button
            type="button"
            size="lg"
            disabled={submitting || (mode === 'register' && !registrationReady)}
            onClick={() => props.onGoogleLogin(mode)}
            className="w-full font-semibold"
          >
            {submitting ? 'Redirection vers Google…' : 'Continuer avec Google'}
          </Button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            TeachMe ne reçoit jamais votre mot de passe Google. Les comptes privilégiés ne peuvent pas être créés par cette inscription.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}