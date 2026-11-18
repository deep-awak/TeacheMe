import type { FormEvent } from 'react';
import { Lock, Upload } from 'lucide-react';

type Props = {
  period: string;
  school: string;
  average: string;
  repeating: boolean;
  subjects: string;
  appreciation: string;
  consent: boolean;
  profileConsent: boolean;
  submitting: boolean;
  onPeriodChange: (value: string) => void;
  onSchoolChange: (value: string) => void;
  onAverageChange: (value: string) => void;
  onRepeatingChange: (value: boolean) => void;
  onSubjectsChange: (value: string) => void;
  onAppreciationChange: (value: string) => void;
  onConsentChange: (value: boolean) => void;
  onProfileConsentChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function BulletinDepositForm(props: Props) {
  return (
    <form onSubmit={props.onSubmit} className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1E2430]"><Lock className="h-4 w-4 text-[#C43914]" /><span>Déposer un nouveau bulletin scolaire</span></div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block text-xs font-medium text-[#525C6E]">Période scolaire<input required value={props.period} onChange={(event) => props.onPeriodChange(event.target.value)} placeholder="Ex: Trimestre 2 — 2026" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
        <label className="block text-xs font-medium text-[#525C6E]">Établissement<input required value={props.school} onChange={(event) => props.onSchoolChange(event.target.value)} placeholder="Ex: Lycée d’Ambatolampy" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
        <label className="block text-xs font-medium text-[#525C6E]">Moyenne générale (/20)<input type="number" step="0.1" min="0" max="20" required value={props.average} onChange={(event) => props.onAverageChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums" /></label>
      </div>
      <label className="block text-xs font-medium text-[#525C6E]">Notes par matière<textarea required rows={3} value={props.subjects} onChange={(event) => props.onSubjectsChange(event.target.value)} placeholder={'Mathématiques : 15/20\nPhysique-Chimie : 14/20\nFrançais : 13.5/20'} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
      <label className="block text-xs font-medium text-[#525C6E]">Appréciation générale (optionnel)<input value={props.appreciation} onChange={(event) => props.onAppreciationChange(event.target.value)} placeholder="Ex: Bon trimestre, élève impliqué" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" /></label>
      <label className="flex items-center gap-2 text-xs text-[#525C6E] cursor-pointer pt-1"><input type="checkbox" checked={props.repeating} onChange={(event) => props.onRepeatingChange(event.target.checked)} className="accent-[#C43914]" /><span>Mentionner un redoublement sur cette période</span></label>
      <label className="flex items-start gap-2.5 text-xs text-[#525C6E] cursor-pointer pt-1"><input type="checkbox" checked={props.consent} onChange={(event) => props.onConsentChange(event.target.checked)} className="mt-0.5 accent-[#C43914]" /><span>Je consens au chiffrement AES-256-GCM de ce bulletin et à sa consultation exclusive par la responsable de l’ONG pour le suivi pédagogique.</span></label>
      <label className="flex items-start gap-2.5 text-xs text-[#525C6E] cursor-pointer"><input type="checkbox" checked={props.profileConsent} onChange={(event) => props.onProfileConsentChange(event.target.checked)} className="mt-0.5 accent-[#C43914]" /><span>J’autorise l’affichage de ma moyenne générale et de mes notes par matière dans mon propre profil. Le bulletin complet et l’appréciation restent réservés à la responsable de l’ONG.</span></label>
      <div className="flex justify-end"><button type="submit" disabled={props.submitting} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"><Upload className="h-4 w-4" /><span>{props.submitting ? 'Chiffrement en cours...' : 'Chiffrer et déposer'}</span></button></div>
    </form>
  );
}
