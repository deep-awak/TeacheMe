import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApp } from '@/context/AppContext';
import { queryKeys } from '@/lib/queryKeys';
import type { StudySession } from '@teachme/shared';
import { Button } from '@/components/ui';

type Props = {
  session: StudySession;
};

export function SessionAttendancePanel({ session }: Props) {
  const { http, user, notify } = useApp();
  const queryClient = useQueryClient();
  const userId = user?.id ?? '';
  const attendanceQuery = useQuery({
    queryKey: queryKeys.privateData(userId, 'session-attendance', session.id),
    queryFn: () => http.getSessionAttendance(session.id),
    enabled: Boolean(userId),
  });
  const [presentIds, setPresentIds] = useState<string[]>([]);

  useEffect(() => {
    if (attendanceQuery.data) {
      setPresentIds(attendanceQuery.data.participants
        .filter((participant) => participant.present === true)
        .map((participant) => participant.userId));
    }
  }, [attendanceQuery.data]);

  const saveAttendance = useMutation({
    mutationFn: () => http.markSessionAttendance(session.id, presentIds),
    onSuccess: async () => {
      notify('Les présences ont été enregistrées.', 'success');
      await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'session-attendance', session.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.privateData(userId, 'attendance') });
    },
    onError: (error) => notify(error instanceof Error ? error.message : 'Enregistrement des présences impossible.', 'error'),
  });

  if (!user || (session.animateurId !== user.id && user.role !== 'SUPERADMIN')) return null;
  if (attendanceQuery.isLoading) return <p className="text-sm text-muted-foreground">Chargement des présences…</p>;
  if (attendanceQuery.error) return <p role="alert" className="text-sm text-destructive">Impossible de charger la feuille de présence.</p>;
  const participants = attendanceQuery.data?.participants ?? [];

  return (
    <section aria-label={`Présences pour ${session.theme}`} className="space-y-3 rounded-lg border bg-muted/30 p-3">
      <div>
        <h4 className="text-sm font-semibold">Feuille de présence</h4>
        <p className="text-xs text-muted-foreground">
          {attendanceQuery.data?.recorded ? 'Modifiez puis enregistrez les présences des participants retenus.' : 'Cochez les participants présents, puis enregistrez.'}
        </p>
      </div>
      {participants.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun participant n’a été retenu pour cette session.</p>
      ) : (
        <ul className="space-y-2">
          {participants.map((participant) => (
            <li key={participant.userId}>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={presentIds.includes(participant.userId)}
                  onChange={(event) => setPresentIds((current) => event.target.checked
                    ? [...current, participant.userId]
                    : current.filter((id) => id !== participant.userId))}
                />
                <span>{participant.name}</span>
                {participant.present !== null && <span className="text-xs text-muted-foreground">· {participant.present ? 'Présent' : 'Absent'}</span>}
              </label>
            </li>
          ))}
        </ul>
      )}
      {participants.length > 0 && (
        <Button type="button" size="sm" disabled={saveAttendance.isPending} onClick={() => saveAttendance.mutate()}>
          {saveAttendance.isPending ? 'Enregistrement…' : 'Enregistrer les présences'}
        </Button>
      )}
    </section>
  );
}