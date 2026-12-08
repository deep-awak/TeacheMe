import { useState } from 'react';
import { CheckCircle2, MessageSquare, Ban, UserPlus, Video, NotebookPen } from 'lucide-react';
import type { PublicUser, StudySession } from '@/shared';
import { Button, Card, CardContent, Separator } from '@/components/ui';
import { SessionNotesPanel } from '@/features/sessions/SessionNotesPanel';

type Props = {
  session: StudySession;
  user: PublicUser;
  onRegister: (sessionId: string) => void;
  onOpenFeedback: (session: StudySession) => void;
  onInviteAll: (sessionId: string) => void;
  onRespondInvitation: (sessionId: string, response: 'ACCEPTEE' | 'REFUSEE') => void;
  onCancel: (session: StudySession) => void;
};

export function SessionCard({ session, user, onRegister, onOpenFeedback, onInviteAll, onRespondInvitation, onCancel }: Props) {
  const [showNotes, setShowNotes] = useState(false);
  const isHost = session.animateurId === user.id;
  const isAdmin = user.role === 'SUPERADMIN';
  const isTargeted = Boolean(user.classeId && session.classeIds.includes(user.classeId));
  const canJoinLive =
    !isAdmin &&
    session.statut === 'EN_COURS' &&
    Date.now() >= Date.parse(session.dateHeure) &&
    Date.now() < Date.parse(session.dateFin) &&
    (isHost || session.isInscrit);

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-primary">{session.matiere}</span>
              <span aria-hidden="true">·</span>
              <span>{session.classeNom}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {new Date(session.dateHeure).toLocaleString('fr-FR')} –{' '}
                {new Date(session.dateFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{session.dureeMinutes} min</span>
              {session.statut === 'ANNULEE' && (
                <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700">Annulée</span>
              )}
              {session.statut === 'SUSPENDUE' && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">Suspendue par l’administration</span>
              )}
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground">{session.theme}</h3>
            <p className="text-sm text-muted-foreground">
              Animateur : <strong className="text-foreground">{session.animateurNom}</strong> ·{' '}
              <span className="tabular-nums">
                {session.inscritsCount} inscrit(s) pour {session.nbPlaces} places
              </span>
              {session.averageRating !== null && session.averageRating !== undefined && (
                <>
                  {' '}
                  · Note : <strong className="tabular-nums text-primary">{session.averageRating}/5</strong> (
                  {session.feedbackCount} avis)
                </>
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {session.statut === 'OUVERTE' && !isHost && !isAdmin && isTargeted && (
              <Button
                type="button"
                size="sm"
                variant={session.isInscrit ? 'outline' : 'default'}
                disabled={session.isInscrit || session.inscritsCount >= session.nbPlaces}
                onClick={() => onRegister(session.id)}
                className={session.isInscrit ? 'border-primary/30 bg-accent text-primary opacity-100' : undefined}
              >
                {session.isInscrit ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Inscrit</span>
                  </>
                ) : session.inscritsCount >= session.nbPlaces ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Complet</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>S’inscrire</span>
                  </>
                )}
              </Button>
            )}
            {canJoinLive && session.meetUrl && (
              <a
                href={session.meetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Video className="h-3.5 w-3.5" />
                <span>Rejoindre Google Meet</span>
              </a>
            )}
            {session.statut === 'TERMINEE' && !isAdmin && (
              <Button type="button" size="sm" variant="outline" onClick={() => onOpenFeedback(session)}>
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Avis & Note</span>
              </Button>
            )}
            {(isHost || session.isInscrit) && !isAdmin && (
              <Button type="button" size="sm" variant="outline" onClick={() => setShowNotes((visible) => !visible)}>
                <NotebookPen className="h-3.5 w-3.5" />
                <span>{showNotes ? 'Fermer les notes' : 'Mes notes'}</span>
              </Button>
            )}
            {isHost && !isAdmin && session.statut === 'OUVERTE' && (
              <>
                <Button type="button" size="sm" variant="outline" onClick={() => onCancel(session)}>
                  <Ban className="h-3.5 w-3.5" />
                  <span>Annuler</span>
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onInviteAll(session.id)}>
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Inviter les élèves de ma classe</span>
                </Button>
              </>
            )}
            {isAdmin && session.statut !== 'TERMINEE' &&
              session.statut !== 'ANNULEE' && session.statut !== 'SUSPENDUE' && (
              <Button type="button" size="sm" variant="outline" onClick={() => onCancel(session)}>
                <Ban className="h-3.5 w-3.5" />
                <span>Suspendre la session</span>
              </Button>
            )}
            {session.invitedIds.includes(user.id) && !session.isInscrit && session.invitationStatus !== 'REFUSEE' && (
              <>
                <Button type="button" size="sm" onClick={() => onRespondInvitation(session.id, 'ACCEPTEE')}>
                  Accepter
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onRespondInvitation(session.id, 'REFUSEE')}>
                  Refuser
                </Button>
              </>
            )}
          </div>
        </div>

        <Separator />
        {session.meetingError && isHost && (
          <p role="status" className="text-sm text-destructive">{session.meetingError}</p>
        )}
        {showNotes && <SessionNotesPanel sessionId={session.id} />}
        <div className="text-xs text-muted-foreground">
          {!isTargeted && !isHost && !isAdmin ? (
            <span>Cette session est réservée aux classes ciblées.</span>
          ) : session.participantsVisible ? (
            session.inscritsDetails && session.inscritsDetails.length > 0 ? (
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-medium text-foreground">Participants :</span>
                {session.inscritsDetails.map((participant) => (
                  <span key={participant.id}>
                    {participant.nomComplet} ({participant.identifiant})
                  </span>
                ))}
              </div>
            ) : (
              <span>Aucun participant inscrit.</span>
            )
          ) : (
            <span>
              {isAdmin
                ? `Détail des participants réservé aux élèves concernés et à l’animateur · ${session.inscritsCount} inscrit(s).`
                : `Les inscrits seront visibles 5 minutes avant le début · ${session.inscritsCount} inscrit(s).`}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
