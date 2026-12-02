import type { Dispatch, SetStateAction } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui';

type SessionFilter = 'ALL' | 'OPEN' | 'LIVE' | 'DONE';

export function SessionFilterTabs({
  value,
  onChange,
}: {
  value: SessionFilter;
  onChange: Dispatch<SetStateAction<SessionFilter>>;
}) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as SessionFilter)}>
      <TabsList className="h-auto flex-wrap p-1" aria-label="Filtrer les sessions">
        <TabsTrigger value="ALL" className="px-3.5 py-1.5">Toutes</TabsTrigger>
        <TabsTrigger value="OPEN" className="px-3.5 py-1.5">Inscriptions ouvertes</TabsTrigger>
        <TabsTrigger value="LIVE" className="px-3.5 py-1.5">Prêtes / En direct</TabsTrigger>
        <TabsTrigger value="DONE" className="px-3.5 py-1.5">Terminées</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
