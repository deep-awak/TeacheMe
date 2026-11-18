import type { FormEvent } from 'react';
import { Save } from 'lucide-react';
import type { PublicUser, SchoolClass } from '@teachme/shared';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar';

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
    <form onSubmit={props.onSubmit} className="space-y-5 rounded-2xl border border-[#E7E3DD] bg-white p-6">
      <div><h3 className="font-display text-lg font-semibold text-[#1E2430]">Informations personnelles</h3><p className="text-sm text-[#525C6E]">Modifiez votre nom, votre classe ou votre présentation.</p></div>
      <div className="grid grid-cols-1 gap-4 border-b border-[#E7E3DD] pb-4 text-xs sm:grid-cols-2">
        <div><span className="block text-[#525C6E]">Identifiant personnel unique</span><strong className="font-mono text-sm text-[#1E2430]">{user.identifiant}</strong></div>
        <div><span className="block text-[#525C6E]">Email du foyer</span><strong className="text-sm text-[#1E2430]">{user.emailFoyer}</strong></div>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Nom complet</span>
        <input required value={name} onChange={(event) => props.onNameChange(event.target.value)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm" />
      </label>
      {user.role !== 'SUPERADMIN' && (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Classe actuelle</span>
          <select value={classId} onChange={(event) => props.onClassChange(event.target.value)} className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm">
            {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} ({schoolClass.niveau})</option>)}
          </select>
        </label>
      )}
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-[#1E2430]">Présentation & matières fortes</span>
        <textarea rows={3} value={bio} onChange={(event) => props.onBioChange(event.target.value)} placeholder="Ex: J’aime aider en géométrie et je cherche un binôme pour l’anglais..." className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3.5 py-2.5 text-sm" />
      </label>
      <fieldset>
        <legend className="text-sm font-medium text-[#1E2430]">Portrait de profil</legend>
        <p className="mt-1 text-xs text-[#788296]">Choisissez un portrait illustré, local et adapté à tous les âges. Votre choix sera enregistré avec le profil.</p>
        <div className="mt-3 grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-12">
          {Array.from({ length: 24 }, (_, index) => (
            <button key={index} type="button" aria-label={`Choisir le portrait ${index + 1}`} aria-pressed={avatarId === index} onClick={() => props.onAvatarChange(index)} className={`flex justify-center rounded-full p-1 transition ${avatarId === index ? 'ring-2 ring-[#C43914] ring-offset-2' : 'hover:bg-[#FAF9F7]'}`}>
              <ProfileAvatar avatarId={index} name={`portrait ${index + 1}`} size="md" />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#C43914] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A82E0E] disabled:opacity-60"><Save className="h-4 w-4" /><span>{saving ? 'Enregistrement...' : 'Enregistrer les modifications'}</span></button>
      </div>
    </form>
  );
}
