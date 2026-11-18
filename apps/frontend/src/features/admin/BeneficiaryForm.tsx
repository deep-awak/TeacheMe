import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { SchoolClass } from '@teachme/shared';

type Props = {
  classes: SchoolClass[];
  name: string;
  username: string;
  email: string;
  classId: string;
  consent: boolean;
  onNameChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onClassIdChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function BeneficiaryForm(props: Props) {
  const { classes, name, username, email, classId, consent } = props;
  return (
    <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <h3 className="font-display font-semibold text-base text-[#1E2430]">Créer un compte bénéficiaire</h3>
      <form onSubmit={props.onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input required value={name} onChange={(event) => props.onNameChange(event.target.value)} placeholder="Nom complet" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <input required value={username} onChange={(event) => props.onUsernameChange(event.target.value)} placeholder="Identifiant unique" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <input required type="email" value={email} onChange={(event) => props.onEmailChange(event.target.value)} placeholder="Adresse email unique" className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <select required value={classId || classes[0]?.id || ''} onChange={(event) => props.onClassIdChange(event.target.value)} className="rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm">
          {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.nom} ({schoolClass.niveau})</option>)}
        </select>
        <label className="sm:col-span-2 flex items-start gap-2 text-xs text-[#525C6E]">
          <input type="checkbox" checked={consent} onChange={(event) => props.onConsentChange(event.target.checked)} className="mt-0.5 accent-[#C43914]" />
          <span>Le consentement du bénéficiaire ou de son représentant légal a été recueilli.</span>
        </label>
        <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium"><Plus className="h-4 w-4" />Créer et envoyer l’email de vérification</button>
      </form>
    </section>
  );
}
