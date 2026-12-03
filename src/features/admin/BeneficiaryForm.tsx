import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { SchoolClass } from '../../../../api_teachme/packages/shared/src';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  NativeSelect,
} from '@/components/ui';

type Props = {
  classes: SchoolClass[];
  name: string;
  username: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  classId: string;
  consent: boolean;
  onNameChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onPasswordConfirmationChange: (value: string) => void;
  onClassIdChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function BeneficiaryForm(props: Props) {
  const { classes, name, username, email, password, passwordConfirmation, classId, consent } = props;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">Créer un compte bénéficiaire</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={props.onSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            required
            value={name}
            onChange={(event) => props.onNameChange(event.target.value)}
            placeholder="Nom complet"
          />
          <Input
            required
            value={username}
            onChange={(event) => props.onUsernameChange(event.target.value)}
            placeholder="Identifiant unique"
          />
          <Input
            required
            type="email"
            value={email}
            onChange={(event) => props.onEmailChange(event.target.value)}
            placeholder="Email du foyer (peut être partagé)"
          />
          <Input
            required
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(event) => props.onPasswordChange(event.target.value)}
            placeholder="Mot de passe initial (12 caractères min.)"
          />
          <Input
            required
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            value={passwordConfirmation}
            onChange={(event) => props.onPasswordConfirmationChange(event.target.value)}
            placeholder="Confirmer le mot de passe initial"
          />
          <NativeSelect
            required
            value={classId || classes[0]?.id || ''}
            onChange={(event) => props.onClassIdChange(event.target.value)}
          >
            {classes.map((schoolClass) => (
              <option key={schoolClass.id} value={schoolClass.id}>
                {schoolClass.nom} ({schoolClass.niveau})
              </option>
            ))}
          </NativeSelect>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted-foreground sm:col-span-2">
            <Checkbox
              checked={consent}
              onCheckedChange={(checked) => props.onConsentChange(Boolean(checked))}
              className="mt-0.5"
            />
            <span>Le consentement du bénéficiaire ou de son représentant légal a été recueilli.</span>
          </label>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Le compte sera activé immédiatement. L’élève devra changer ce mot de passe à sa première connexion.
          </p>
          <Button type="submit" className="sm:col-span-2">
            <Plus className="h-4 w-4" />
            <span>Créer le compte bénéficiaire</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
