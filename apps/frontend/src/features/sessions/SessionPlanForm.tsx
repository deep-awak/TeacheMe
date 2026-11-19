import type { FormEvent } from 'react';
import type { SchoolClass } from '@teachme/shared';
import { formatDateTimeLocal } from '@/features/sessions/sessionDates';

type Props = {
  classes: SchoolClass[];
  targetClassIds: string[];
  subject: string;
  theme: string;
  startAt: string;
  endAt: string;
  places: number;
  saving: boolean;
  onSubjectChange: (value: string) => void;
  onThemeChange: (value: string) => void;
  onClassIdsChange: (update: (selected: string[]) => string[]) => void;
  onStartAtChange: (value: string) => void;
  onEndAtChange: (value: string) => void;
  onPlacesChange: (value: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function SessionPlanForm({
  classes,
  targetClassIds,
  subject,
  theme,
  startAt,
  endAt,
  places,
  saving,
  onSubjectChange,
  onThemeChange,
  onClassIdsChange,
  onStartAtChange,
  onEndAtChange,
  onPlacesChange,
  onSubmit,
}: Props) {
  return (
    <form onSubmit={onSubmit} className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <h3 className="font-display font-semibold text-base text-[#1E2430]">Planifier une nouvelle session d’entraide</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block text-xs font-medium text-[#525C6E]">
          Matière
          <input required value={subject} onChange={(event) => onSubjectChange(event.target.value)} placeholder="Ex: Mathématiques" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <div>
          <span className="block text-xs font-medium text-[#525C6E] mb-1">Classes ciblées</span>
          <div className="max-h-36 overflow-y-auto rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] p-2 space-y-1">
            {classes.map((schoolClass) => (
              <label key={schoolClass.id} className="flex items-center gap-2 px-1 py-1 text-sm text-[#1E2430]">
                <input type="checkbox" checked={targetClassIds.includes(schoolClass.id)} onChange={() => onClassIdsChange((selected) => {
                  const current = selected.length > 0 ? selected : targetClassIds;
                  if (current.includes(schoolClass.id)) {
                    return current.length > 1 ? current.filter((id) => id !== schoolClass.id) : current;
                  }
                  return [...current, schoolClass.id];
                })} className="accent-[#C43914]" />
                {schoolClass.nom}
              </label>
            ))}
          </div>
        </div>
        <label className="block text-xs font-medium text-[#525C6E]">
          Début de la session
          <input type="datetime-local" required min={formatDateTimeLocal(new Date(Date.now() + 5 * 60_000))} value={startAt} onChange={(event) => onStartAtChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Places (5 à 10) : <strong className="tabular-nums">{places}</strong>
          <input type="range" min={5} max={10} value={places} onChange={(event) => onPlacesChange(Number(event.target.value))} className="mt-2 w-full accent-[#C43914]" />
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <label className="block text-xs font-medium text-[#525C6E] sm:col-span-3">
          Thème de la séance
          <input required value={theme} onChange={(event) => onThemeChange(event.target.value)} placeholder="Ex: Corrigé du sujet Bac 2025 — Fonctions exponentielles" className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-[#525C6E]">
          Fin de la session
          <input type="datetime-local" required min={startAt ? formatDateTimeLocal(new Date(new Date(startAt).getTime() + 15 * 60_000)) : undefined} max={startAt ? formatDateTimeLocal(new Date(new Date(startAt).getTime() + 180 * 60_000)) : undefined} value={endAt} onChange={(event) => onEndAtChange(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums" />
        </label>
      </div>
      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap">
          {saving ? 'Publication...' : 'Ouvrir les inscriptions'}
        </button>
      </div>
    </form>
  );
}
