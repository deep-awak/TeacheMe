import type { FormEvent } from 'react';
import { Star } from 'lucide-react';
import type { PublicUser, SessionFeedback, StudySession } from '@teachme/shared';

type Props = {
  session: StudySession;
  user: PublicUser;
  feedbacks: SessionFeedback[];
  note: number;
  comment: string;
  onNoteChange: (note: number) => void;
  onCommentChange: (comment: string) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function SessionFeedbackPanel({
  session,
  user,
  feedbacks,
  note,
  comment,
  onNoteChange,
  onCommentChange,
  onClose,
  onSubmit,
}: Props) {
  return (
    <section className="bg-white rounded-2xl border border-[#E7E3DD] p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-[#525C6E]">Évaluation post-session (RG-13)</p>
          <h3 className="font-display font-semibold text-lg text-[#1E2430]">{session.theme} — Animateur : {session.animateurNom}</h3>
        </div>
        <button type="button" onClick={onClose} className="text-xs text-[#525C6E] hover:text-[#1E2430]">Fermer</button>
      </div>
      {session.animateurId !== user.id && (
        <form onSubmit={onSubmit} className="space-y-3 border-b border-[#E7E3DD] pb-5">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-[#1E2430]">Note :</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" onClick={() => onNoteChange(value)} className={`p-1.5 rounded-md ${value <= note ? 'text-[#C43914]' : 'text-[#D1CBC2]'}`} aria-label={`Donner ${value} sur 5`}>
                  <Star className="h-5 w-5 fill-current" />
                </button>
              ))}
            </div>
            <span className="text-xs font-mono tabular-nums text-[#525C6E]">{note}/5</span>
          </div>
          <textarea required rows={2} value={comment} onChange={(event) => onCommentChange(event.target.value)} placeholder="Partagez ce qui vous a aidé pendant cette séance..." className="w-full rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white text-sm font-medium whitespace-nowrap">Envoyer mon avis</button>
        </form>
      )}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-[#525C6E]">Avis des participants ({feedbacks.length})</h4>
        {feedbacks.length === 0 ? (
          <p className="text-sm text-[#525C6E]">Aucun avis pour le moment.</p>
        ) : (
          <ul className="divide-y divide-[#E7E3DD]">
            {feedbacks.map((feedback) => (
              <li key={feedback.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between text-xs text-[#525C6E]">
                  <strong className="text-[#1E2430]">{feedback.auteurNom}</strong>
                  <span className="font-mono tabular-nums text-[#C43914] font-semibold">{feedback.note}/5</span>
                </div>
                <p className="text-sm text-[#1E2430] mt-1">{feedback.commentaire}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
