import type { FormEvent } from 'react';
import type { SchoolClass } from '@teachme/shared';
import { formatDateTimeLocal } from '@/features/sessions/sessionDates';
import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, FormField, Input } from '@/components/ui';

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
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">
          Planifier une nouvelle session d’entraide
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Matière" htmlFor="session-subject">
              <Input
                id="session-subject"
                required
                value={subject}
                onChange={(event) => onSubjectChange(event.target.value)}
                placeholder="Ex: Mathématiques"
              />
            </FormField>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-foreground">Classes ciblées</span>
              <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border border-input bg-background/70 p-2.5">
                {classes.map((schoolClass) => (
                  <label key={schoolClass.id} className="flex cursor-pointer items-center gap-2 px-1 py-0.5 text-sm text-foreground">
                    <Checkbox
                      checked={targetClassIds.includes(schoolClass.id)}
                      onCheckedChange={() =>
                        onClassIdsChange((selected) => {
                          const current = selected.length > 0 ? selected : targetClassIds;
                          if (current.includes(schoolClass.id)) {
                            return current.length > 1 ? current.filter((id) => id !== schoolClass.id) : current;
                          }
                          return [...current, schoolClass.id];
                        })
                      }
                    />
                    <span>{schoolClass.nom}</span>
                  </label>
                ))}
              </div>
            </div>

            <FormField label="Début de la session" htmlFor="session-start">
              <Input
                id="session-start"
                type="datetime-local"
                required
                min={formatDateTimeLocal(new Date(Date.now() + 5 * 60_000))}
                value={startAt}
                onChange={(event) => onStartAtChange(event.target.value)}
              />
            </FormField>

            <FormField label={`Places (5 à 10) : ${places}`} htmlFor="session-places">
              <input
                id="session-places"
                type="range"
                min={5}
                max={10}
                value={places}
                onChange={(event) => onPlacesChange(Number(event.target.value))}
                className="mt-3 w-full accent-primary"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <FormField label="Thème de la séance" htmlFor="session-theme" className="sm:col-span-3">
              <Input
                id="session-theme"
                required
                value={theme}
                onChange={(event) => onThemeChange(event.target.value)}
                placeholder="Ex: Corrigé du sujet Bac 2025 — Fonctions exponentielles"
              />
            </FormField>
            <FormField label="Fin de la session" htmlFor="session-end">
              <Input
                id="session-end"
                type="datetime-local"
                required
                min={startAt ? formatDateTimeLocal(new Date(new Date(startAt).getTime() + 15 * 60_000)) : undefined}
                max={startAt ? formatDateTimeLocal(new Date(new Date(startAt).getTime() + 180 * 60_000)) : undefined}
                value={endAt}
                onChange={(event) => onEndAtChange(event.target.value)}
                className="tabular-nums"
              />
            </FormField>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? 'Publication...' : 'Ouvrir les inscriptions'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
