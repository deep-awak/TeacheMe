import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { SchoolClass } from '@teachme/shared';

export function AdminClassesPanel({
  classes, name, level, onNameChange, onLevelChange, onSubmit,
}: {
  classes: SchoolClass[];
  name: string;
  level: string;
  onNameChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <h3 className="font-display font-semibold text-base text-[#1E2430]">Classes scolaires configurées ({classes.length})</h3>
      <div className="flex flex-wrap gap-3 text-xs text-[#525C6E]">
        {classes.map((schoolClass) => (
          <div key={schoolClass.id} className="px-3.5 py-2 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7]"><strong className="text-[#1E2430]">{schoolClass.nom}</strong> · {schoolClass.niveau}</div>
        ))}
      </div>
      <form onSubmit={onSubmit} className="pt-3 border-t border-[#E7E3DD] flex flex-col sm:flex-row gap-3">
        <input required value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="Nom de classe (ex: Seconde A)" className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <input required value={level} onChange={(event) => onLevelChange(event.target.value)} placeholder="Niveau (ex: Lycée)" className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap"><Plus className="h-4 w-4" /><span>Ajouter la classe</span></button>
      </form>
    </section>
  );
}
