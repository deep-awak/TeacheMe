import type { FormEvent } from 'react';
import { Star } from 'lucide-react';
import type { PublicUser, SessionFeedback, StudySession } from '../../../../api_teachme/packages/shared/src';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Separator,
  Textarea,
} from '@/components/ui';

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
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto rounded-2xl p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogDescription className="text-xs">Évaluation post-session (RG-13)</DialogDescription>
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            {session.theme} — Animateur : {session.animateurNom}
          </DialogTitle>
        </DialogHeader>

        {session.animateurId !== user.id && (
          <>
            <form onSubmit={onSubmit} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-foreground">Note :</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Button
                      key={value}
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onNoteChange(value)}
                      className={value <= note ? 'text-primary hover:text-primary' : 'text-border hover:text-muted-foreground'}
                      aria-label={`Donner ${value} sur 5`}
                    >
                      <Star className="h-5 w-5 fill-current" />
                    </Button>
                  ))}
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">{note}/5</span>
              </div>
              <Textarea
                required
                rows={3}
                value={comment}
                onChange={(event) => onCommentChange(event.target.value)}
                placeholder="Partagez ce qui vous a aidé pendant cette séance..."
              />
              <Button type="submit">Envoyer mon avis</Button>
            </form>
            <Separator />
          </>
        )}

        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-muted-foreground">
            Avis des participants ({feedbacks.length})
          </h4>
          {feedbacks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun avis pour le moment.</p>
          ) : (
            <ul className="divide-y divide-border">
              {feedbacks.map((feedback) => (
                <li key={feedback.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <strong className="text-foreground">{feedback.auteurNom}</strong>
                    <span className="font-mono font-semibold tabular-nums text-primary">
                      {feedback.note}/5
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-foreground">{feedback.commentaire}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
