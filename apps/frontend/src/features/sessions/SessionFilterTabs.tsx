import type { Dispatch, SetStateAction } from 'react';

type SessionFilter = 'ALL' | 'OPEN' | 'LIVE' | 'DONE';

export function SessionFilterTabs({
  value,
  onChange,
}: {
  value: SessionFilter;
  onChange: Dispatch<SetStateAction<SessionFilter>>;
}) {
  return (
    <nav className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F1ED] rounded-lg" aria-label="Filtrer les sessions">
      {([['ALL', 'Toutes'], ['OPEN', 'Inscriptions ouvertes'], ['LIVE', 'Prêtes / En direct'], ['DONE', 'Terminées']] as const).map(([id, label]) => (
        <button key={id} type="button" onClick={() => onChange(id)} className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${value === id ? 'bg-white text-[#1E2430] shadow-xs' : 'text-[#525C6E] hover:text-[#1E2430]'}`}>{label}</button>
      ))}
    </nav>
  );
}
