import { useState, type FormEvent } from 'react';
import { UpdatePasswordSchema } from '../../../../api_teachme/packages/shared/src';
import { useApp } from '@/context/AppContext';
import { HttpApiError } from '@/lib/httpClient';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FeedbackAlert,
  FormField,
  Input,
} from '@/components/ui';

export function PasswordSettingsForm({ required = false }: { required?: boolean }) {
  const { http, user, setUser, notify } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const hasPassword = Boolean(user.hasPassword);
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = UpdatePasswordSchema.safeParse({
      ...(hasPassword ? { currentPassword } : {}),
      newPassword,
      confirmationMotDePasse: confirmation,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Veuillez vérifier le formulaire.');
      return;
    }

    setSaving(true);
    try {
      const result = await http.updatePassword(parsed.data);
      setUser(result.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      notify('Mot de passe mis à jour.', 'success');
    } catch (requestError) {
      setError(requestError instanceof HttpApiError ? requestError.message : 'Modification du mot de passe impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-lg font-semibold">
          {required ? 'Changez votre mot de passe initial' : 'Mot de passe'}
        </CardTitle>
        <CardDescription>
          {required
            ? 'Pour protéger votre compte bénéficiaire, remplacez le mot de passe remis par l’administrateur avant de continuer.'
            : hasPassword
              ? 'Vous pouvez modifier le mot de passe de votre compte.'
              : 'Votre compte utilise Google. Vous pouvez ajouter un mot de passe pour vous connecter aussi avec votre identifiant.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          {hasPassword && (
            <FormField label="Mot de passe actuel" htmlFor="password-current">
              <Input
                id="password-current"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </FormField>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nouveau mot de passe (12 caractères min.)" htmlFor="password-new">
              <Input
                id="password-new"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </FormField>
            <FormField label="Confirmer le nouveau mot de passe" htmlFor="password-confirm">
              <Input
                id="password-confirm"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
            </FormField>
          </div>
          {error && <FeedbackAlert tone="error">{error}</FeedbackAlert>}
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Enregistrement...' : required ? 'Changer et continuer' : hasPassword ? 'Modifier le mot de passe' : 'Ajouter un mot de passe'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
