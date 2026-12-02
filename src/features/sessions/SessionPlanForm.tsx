import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { SchoolClass, StudySession } from '../../../../api_teachme/packages/shared/src';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDateTimeLocal } from '@/features/sessions/sessionDates';
import { Button, Checkbox, FormField, Input } from '@/components/ui';

type Props = {
  classes: SchoolClass[];
  targetClassIds: string[];
  subject: string;
  theme: string;
  startAt: string;
  endAt: string;
  places: number;
  sessions: StudySession[];
  saving: boolean;
  editingSessionId?: string | null;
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
  sessions,
  saving,
  editingSessionId = null,
  onSubjectChange,
  onThemeChange,
  onClassIdsChange,
  onStartAtChange,
  onEndAtChange,
  onPlacesChange,
  onSubmit,
}: Props) {
  const parsedInitialStart = new Date(startAt);
  const initialStart = Number.isNaN(parsedInitialStart.getTime()) ? new Date() : parsedInitialStart;
  const initialMonday = new Date(initialStart);
  initialMonday.setHours(0, 0, 0, 0);
  initialMonday.setDate(initialMonday.getDate() - ((initialMonday.getDay() + 6) % 7));

  const [weekStart, setWeekStart] = useState(initialMonday);
  const [dragAnchor, setDragAnchor] = useState<Date | null>(null);
  const [movingDurationMinutes, setMovingDurationMinutes] = useState<number | null>(null);

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return date;
  }), [weekStart]);

  const halfHours = Array.from({ length: 24 }, (_, index) => 8 * 60 + index * 30);

  const moveWeek = (offset: number) => {
    const next = new Date(weekStart);
    next.setDate(next.getDate() + offset * 7);
    setWeekStart(next);
  };

  const beginSelection = (slot: Date) => {
    if (slot.getTime() <= Date.now()) return;
    setDragAnchor(slot);
    onStartAtChange(formatDateTimeLocal(slot));
    onEndAtChange(formatDateTimeLocal(new Date(slot.getTime() + 30 * 60_000)));
  };

  const extendSelection = (slot: Date) => {
    if (!dragAnchor || slot.getTime() <= Date.now()) return;
    const earlier = slot < dragAnchor ? slot : dragAnchor;
    const later = slot < dragAnchor ? dragAnchor : slot;
    onStartAtChange(formatDateTimeLocal(earlier));
    onEndAtChange(formatDateTimeLocal(new Date(later.getTime() + 30 * 60_000)));
  };

  const endSelection = () => {
    setDragAnchor(null);
    setMovingDurationMinutes(null);
  };

  const clearDraft = () => {
    onStartAtChange('');
    onEndAtChange('');
  };

  const beginMovingSelection = (slot: Date) => {
    const selectedStartDate = new Date(startAt);
    const selectedEndDate = new Date(endAt);
    if (Number.isNaN(selectedStartDate.getTime()) || Number.isNaN(selectedEndDate.getTime())) {
      beginSelection(slot);
      return;
    }
    const duration = (selectedEndDate.getTime() - selectedStartDate.getTime()) / 60_000;
    if (duration < 30) return;
    setDragAnchor(slot);
    setMovingDurationMinutes(duration);
  };

  const moveSelectionTo = (slot: Date) => {
    if (movingDurationMinutes === null || slot.getTime() <= Date.now()) return;
    onStartAtChange(formatDateTimeLocal(slot));
    onEndAtChange(formatDateTimeLocal(new Date(slot.getTime() + movingDurationMinutes * 60_000)));
  };

  useEffect(() => {
    if (!dragAnchor) return;
    window.addEventListener('pointerup', endSelection);
    window.addEventListener('pointercancel', endSelection);
    return () => {
      window.removeEventListener('pointerup', endSelection);
      window.removeEventListener('pointercancel', endSelection);
    };
  }, [dragAnchor]);

  const selectedStart = new Date(startAt);
  const monthLabel = weekStart.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="h-full min-h-0 w-full flex-1 overflow-hidden bg-card">
      <form onSubmit={onSubmit} className="h-full min-h-0">
        <div className="grid h-full min-h-0 w-full grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="border-b border-border p-5 lg:border-b-0 lg:border-r">
            <div className="mb-5 flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">Créer un créneau</h2>
            </div>

            <div className="space-y-5">
              <FormField label="Titre" htmlFor="session-subject">
                <Input
                  id="session-subject"
                  required
                  value={subject}
                  onChange={(event) => onSubjectChange(event.target.value)}
                  placeholder="Ajouter un titre"
                />
              </FormField>

              <FormField label="Thème de la séance" htmlFor="session-theme">
                <Input
                  id="session-theme"
                  required
                  value={theme}
                  onChange={(event) => onThemeChange(event.target.value)}
                  placeholder="Ex: Corrigé du sujet Bac 2025"
                />
              </FormField>

              <div className="space-y-2">
                <span className="block text-sm font-medium">Classes ciblées</span>
                <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-input p-2">
                  {classes.map((schoolClass) => (
                    <label key={schoolClass.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm">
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

              <FormField label={`Places disponibles : ${places}`} htmlFor="session-places">
                <input
                  id="session-places"
                  type="range"
                  min={5}
                  max={10}
                  value={places}
                  onChange={(event) => onPlacesChange(Number(event.target.value))}
                  className="mt-2 w-full accent-primary"
                />
              </FormField>
            </div>
          </div>

          <div className="flex min-h-0 min-w-0 flex-col p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-primary">Disponibilité générale</p>
                <p className="font-display font-semibold capitalize text-foreground">{monthLabel}</p>
              </div>
              <div className="flex gap-1">
                <Button type="button" variant="outline" size="icon" onClick={() => moveWeek(-1)} disabled={weekStart <= new Date(new Date().setHours(0, 0, 0, 0))} aria-label="Semaine précédente">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" size="icon" onClick={() => moveWeek(1)} aria-label="Semaine suivante">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="min-h-[360px] flex-1 overflow-auto rounded-lg border border-border/70">
              <div className="min-w-[620px] lg:min-w-0 lg:w-full">
                <div className="sticky top-0 z-10 grid grid-cols-[52px_repeat(7,minmax(72px,1fr))] border-b border-border bg-card">

                  <div />
                  {weekDays.map((date) => {
                    const isSelected = !Number.isNaN(selectedStart.getTime())
                      && date.toDateString() === selectedStart.toDateString();
                    const dayEnd = new Date(date);
                    dayEnd.setHours(23, 59, 59, 999);
                    const isPast = dayEnd.getTime() < Date.now();
                    return (
                      <button
                        key={date.toISOString()}
                        type="button"
                        disabled={isPast}
                        className={`pb-3 text-center ${isPast ? 'cursor-not-allowed opacity-40' : ''}`}
                      >
                        <span className="block text-[10px] font-semibold uppercase text-muted-foreground">
                          {date.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}
                        </span>
                        <span className={`mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${isSelected ? 'bg-primary text-primary-foreground' : 'text-foreground'}`}>
                          {date.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-[52px_repeat(7,minmax(72px,1fr))]">
                  {halfHours.map((minutesFromMidnight) => (
                    <div key={minutesFromMidnight} className="contents">
                      <div className="border-r border-border pr-2 pt-1 text-right text-[9px] tabular-nums text-muted-foreground">
                        {String(Math.floor(minutesFromMidnight / 60)).padStart(2, '0')}:{String(minutesFromMidnight % 60).padStart(2, '0')}
                      </div>
                      {weekDays.map((date) => {
                        const slotStart = new Date(date);
                        slotStart.setHours(Math.floor(minutesFromMidnight / 60), minutesFromMidnight % 60, 0, 0);
                        const slotEnd = new Date(slotStart.getTime() + 30 * 60_000);
                        const selectedEnd = new Date(endAt);
                        const isSelected = !Number.isNaN(selectedStart.getTime())
                          && !Number.isNaN(selectedEnd.getTime())
                          && slotStart.getTime() >= selectedStart.getTime()
                          && slotStart.getTime() < selectedEnd.getTime();
                        const matchingSession = sessions.find((session) => {
                          const sessionStart = new Date(session.dateHeure);
                          const sessionEnd = new Date(session.dateFin);
                          return sessionStart < slotEnd && sessionEnd > slotStart;
                        });
                        const isStarted = Boolean(matchingSession && new Date(matchingSession.dateHeure).getTime() <= Date.now());
                        const isFull = Boolean(matchingSession && matchingSession.inscritsCount >= matchingSession.nbPlaces);
                        const isExistingFuture = Boolean(matchingSession && !isStarted && !isFull);
                        const isPast = slotEnd.getTime() <= Date.now();
                        const isUnavailable = isPast || Boolean(matchingSession) || isStarted || isFull;
                        return (
                          <button
                            key={`${date.toISOString()}-${minutesFromMidnight}`}
                            type="button"
                            disabled={isUnavailable}
                            onPointerDown={(event) => {
                              event.preventDefault();
                              if (isUnavailable) return;
                              if (isSelected) beginMovingSelection(slotStart);
                              else beginSelection(slotStart);
                            }}
                            onPointerEnter={() => {
                              if (!dragAnchor || isUnavailable) return;
                              if (movingDurationMinutes !== null) moveSelectionTo(slotStart);
                              else extendSelection(slotStart);
                            }}
                            onPointerUp={endSelection}
                            className={`relative h-10 border-b border-r border-border/70 transition-colors ${isPast
                              ? 'cursor-not-allowed bg-slate-200/80'
                              : matchingSession && (isStarted || isFull)
                                ? 'cursor-not-allowed bg-red-500/35 ring-1 ring-inset ring-red-500'
                                : isSelected || isExistingFuture
                                  ? 'bg-sky-500/35 ring-1 ring-inset ring-sky-600'
                                  : 'bg-background hover:bg-sky-100'}`}
                            aria-label={`Choisir ${date.toLocaleDateString('fr-FR')} à ${slotStart.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
                          >
                            {isSelected && slotStart.getTime() === selectedStart.getTime() && (
                              <span
                                role="button"
                                tabIndex={0}
                                aria-label="Annuler ce créneau"
                                title="Annuler ce créneau"
                                onPointerDown={(event) => {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  clearDraft();
                                }}
                                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90 text-sky-700 shadow-sm ring-1 ring-sky-500"
                              >
                                <X className="h-3 w-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? 'Enregistrement...' : editingSessionId ? 'Modifier le créneau' : 'Ouvrir les inscriptions'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
