import { CheckCircle2, MessageSquare, UserPlus, Video } from 'lucide-react';
import type { PublicUser, StudySession } from '@teachme/shared';

type Props = {
  session: StudySession;
  user: PublicUser;
  onRegister: (sessionId: string) => void;
  onEnterLive: (session: StudySession) => void;
  onOpenFeedback: (session: StudySession) => void;
};

export function SessionCard({ session, user, onRegister, onEnterLive, onOpenFeedback }: Props) {
  const isHost = session.animateurId === user.id;
  const isAdmin = user.role === 'SUPERADMIN';
  const isTargeted = Boolean(user.classeId && session.classeIds.includes(user.classeId));
  const canJoinLive =
    session.statut === 'EN_COURS' &&
    Date.now() >= Date.parse(session.dateHeure) &&
    Date.now() < Date.parse(session.dateFin) &&
    (isHost || isAdmin || session.isSelectionne);

  return (
    <article className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#525C6E]">
            <span className="font-semibold text-[#C43914]">{session.matiere}</span><span aria-hidden="true">·</span>
            <span>{session.classeNom}</span><span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{new Date(session.dateHeure).toLocaleString('fr-FR')} – {new Date(session.dateFin).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span aria-hidden="true">·</span><span className="tabular-nums">{session.dureeMinutes} min</span>
          </div>
          <h3 className="font-display font-semibold text-lg text-[#1E2430]">{session.theme}</h3>
          <p className="text-sm text-[#525C6E]">
            Animateur : <strong className="text-[#1E2430]">{session.animateurNom}</strong> ·{' '}
            <span className="tabular-nums">{session.inscritsCount} inscrit(s) pour {session.nbPlaces} places</span>
            {session.averageRating !== null && session.averageRating !== undefined && (
              <> · Note : <strong className="tabular-nums text-[#C43914]">{session.averageRating}/5</strong> ({session.feedbackCount} avis)</>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {session.statut === 'OUVERTE' && !isHost && !isAdmin && isTargeted && (
            <button type="button" disabled={session.isInscrit} onClick={() => onRegister(session.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${session.isInscrit ? 'bg-[#FDF2EE] text-[#C43914] border border-[#F3CFC4]' : 'bg-[#C43914] hover:bg-[#A82E0E] text-white'}`}>
              {session.isInscrit ? <><CheckCircle2 className="h-3.5 w-3.5" /><span>Inscrit</span></> : <><UserPlus className="h-3.5 w-3.5" /><span>S’inscrire</span></>}
            </button>
          )}
          {canJoinLive && (
            <button type="button" onClick={() => onEnterLive(session)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-xs font-medium whitespace-nowrap">
              <Video className="h-3.5 w-3.5" /><span>Entrer en salle Live</span>
            </button>
          )}
          {session.statut === 'TERMINEE' && (
            <button type="button" onClick={() => onOpenFeedback(session)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E7E3DD] hover:border-[#C43914] text-xs font-medium text-[#1E2430] whitespace-nowrap">
              <MessageSquare className="h-3.5 w-3.5" /><span>Avis & Note</span>
            </button>
          )}
        </div>
      </div>
      <div className="pt-3 border-t border-[#E7E3DD] text-xs text-[#525C6E]">
        {!isTargeted && !isHost && !isAdmin ? (
          <span>Cette session est réservée aux classes ciblées.</span>
        ) : session.participantsVisible ? (
          session.inscritsDetails && session.inscritsDetails.length > 0 ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span className="font-medium text-[#1E2430]">Participants :</span>
              {session.inscritsDetails.map((participant) => (
                <span key={participant.id} className={participant.selectionne ? 'text-[#C43914] font-medium' : ''}>
                  {participant.nomComplet} ({participant.identifiant}){participant.selectionne ? ' · Retenu' : ''}
                </span>
              ))}
            </div>
          ) : <span>Aucun participant inscrit.</span>
        ) : <span>La liste des participants sera visible 5 minutes avant le début · {session.inscritsCount} inscrit(s).</span>}
      </div>
    </article>
  );
}
