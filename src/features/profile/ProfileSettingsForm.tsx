import type { FormEvent } from 'react';
import { Save } from 'lucide-react';
import type { PublicUser, SchoolClass } from '@/shared';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  NativeSelect,
  ProfileAvatar,
  Separator,
  Textarea,
} from '@/components/ui';

type Props = {
  user: PublicUser;
  classes: SchoolClass[];
  name: string;
  classId: string;
  bio: string;
  avatarId: number;
  saving: boolean;
  onNameChange: (value: string) => void;
  onClassChange: (value: string) => void;
  onBioChange: (value: string) => void;
  onAvatarChange: (value: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function ProfileSettingsForm(props: Props) {
  const { user, classes, name, classId, bio, avatarId, saving } = props;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-lg font-semibold">
          Informations personnelles
        </CardTitle>
        <CardDescription>
          Modifiez votre nom, votre classe ou votre présentation. Après affectation à un groupe, demandez à l’administrateur de changer votre classe.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={props.onSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <span className="block text-muted-foreground">Identifiant personnel unique</span>
              <strong className="font-mono text-sm text-foreground">{user.identifiant}</strong>
            </div>
            <div>
              <span className="block text-muted-foreground">Email du foyer</span>
              <strong className="text-sm text-foreground">{user.emailFoyer}</strong>
            </div>
          </div>
          <Separator />

          <FormField label="Nom complet" htmlFor="profile-name">
            <Input
              id="profile-name"
              required
              value={name}
              onChange={(event) => props.onNameChange(event.target.value)}
            />
          </FormField>

          {user.role !== 'SUPERADMIN' && (
            <FormField label="Classe actuelle" htmlFor="profile-class">
              <NativeSelect
                id="profile-class"
                value={classId}
                onChange={(event) => props.onClassChange(event.target.value)}
              >
                {user.classeId && !classes.some((schoolClass) => schoolClass.id === user.classeId) && (
                  <option value={user.classeId} disabled>
                    {user.classeNom ?? 'Ancienne classe'} — à réaffecter
                  </option>
                )}
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.nom} ({schoolClass.niveau})
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}

          <FormField label="Présentation & matières fortes" htmlFor="profile-bio">
            <Textarea
              id="profile-bio"
              rows={3}
              value={bio}
              onChange={(event) => props.onBioChange(event.target.value)}
              placeholder="Ex: J’aime aider en géométrie et je cherche un binôme pour l’anglais..."
            />
          </FormField>

          <fieldset>
            <legend className="text-sm font-medium text-foreground">Avatar du profil</legend>
            <p className="mt-1 text-xs text-muted-foreground">
              Choisissez un personnage 3D parmi les 24 avatars disponibles. Votre choix sera enregistré avec votre profil.
            </p>
            <div className="mt-3 grid grid-cols-6 gap-2.5 sm:grid-cols-8 md:grid-cols-12">
              {Array.from({ length: 24 }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Choisir l’avatar ${index + 1}`}
                  aria-pressed={avatarId === index}
                  onClick={() => props.onAvatarChange(index)}
                  className={`flex justify-center rounded-full p-1 transition ${
                    avatarId === index
                      ? 'scale-105 ring-2 ring-primary ring-offset-2'
                      : 'hover:scale-105 hover:bg-muted'
                  }`}
                >
                  <ProfileAvatar avatarId={index} name={`avatar ${index + 1}`} size="md" />
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
