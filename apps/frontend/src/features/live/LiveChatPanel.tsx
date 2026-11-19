import type { FormEvent, RefObject } from 'react';
import { MessageCircle, Send, Users } from 'lucide-react';
import type { PublicUser } from '@teachme/shared';
import type { LiveChatMessage, LiveParticipant } from '@/features/live/liveRoomTypes';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

type Props = {
  participants: LiveParticipant[];
  messages: LiveChatMessage[];
  user: PublicUser | null;
  mySocketId: string;
  previewMode: boolean;
  meInRoom: boolean;
  text: string;
  chatEndRef: RefObject<HTMLDivElement | null>;
  onTextChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function LiveChatPanel({
  participants, messages, user, mySocketId, previewMode, meInRoom, text,
  chatEndRef, onTextChange, onSubmit,
}: Props) {
  return (
    <aside className="order-2 flex min-h-0 flex-col border-t border-[#E8EAEC] bg-[#F1F1F1] lg:order-1 lg:border-r lg:border-t-0">
      <div className="shrink-0 border-b border-[#E0E2E4] px-4 py-3 sm:px-5 sm:py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#12161A] shadow-sm"><MessageCircle className="h-4 w-4" /></span>
            <div><h2 className="font-display text-base font-bold text-[#16191D]">Chat en direct</h2><p className="text-[11px] text-[#7C838A]">Tous les participants peuvent écrire</p></div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-medium text-[#555D65] shadow-sm">
            <span className={`h-1.5 w-1.5 rounded-full ${meInRoom ? 'bg-[#35B58D]' : 'bg-[#A4AAB0]'}`} />
            {previewMode ? 'Mode aperçu' : meInRoom ? 'Connecté' : 'Connexion'}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex -space-x-2">
            {participants.slice(0, 5).map((participant) => (
              <span key={participant.socketId} title={participant.nomComplet} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F1F1F1] bg-[#FDF2EE] text-[9px] font-bold text-[#A82E0E]">{initials(participant.nomComplet)}</span>
            ))}
            {participants.length > 5 && <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F1F1F1] bg-white text-[9px] font-semibold text-[#4C555E]">+{participants.length - 5}</span>}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#68717A]"><Users className="h-3.5 w-3.5" />{participants.length} en salle</span>
        </div>
      </div>
      <div role="log" aria-label="Messages de la discussion" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[140px] flex-col items-center justify-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#838C94] shadow-sm"><MessageCircle className="h-5 w-5" /></span>
            <p className="mt-3 text-sm font-semibold text-[#394149]">La discussion commence ici</p>
            <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-[#858C93]">Posez une question ou partagez une idée avec les participants.</p>
          </div>
        ) : messages.map((message) => {
          const isMine = previewMode
            ? message.authorIdentifiant === 'preview-current-user'
            : message.authorIdentifiant === user?.identifiant;
          return (
            <div key={message.id} className={`flex items-end gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isMine ? 'bg-[#10141A] text-white' : 'bg-white text-[#343B42]'}`}>{initials(message.authorNom)}</span>
              <div className={`flex max-w-[82%] flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-[#818990]">
                  <span className="font-semibold text-[#4D555D]">{isMine ? 'Vous' : message.authorNom}</span>
                  <time dateTime={message.sentAt}>{new Date(message.sentAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>
                </div>
                <p className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${isMine ? 'rounded-br-md bg-[#C43914] text-white' : 'rounded-bl-md border border-white bg-white text-[#252B31] shadow-sm'}`}>{message.message}</p>
              </div>
            </div>
          );
        })}
        <div ref={chatEndRef} />
      </div>
      <form onSubmit={onSubmit} className="shrink-0 border-t border-[#E0E2E4] bg-[#F1F1F1] p-3 sm:p-4">
        <div className="flex items-center gap-2 rounded-2xl border border-[#E0E2E4] bg-white p-1.5 pl-3 shadow-sm focus-within:border-[#C43914]">
          <input value={text} onChange={(event) => onTextChange(event.target.value)} placeholder={previewMode ? 'Chat de démonstration' : meInRoom ? 'Écrire un message...' : 'Connexion à la salle...'} aria-label="Votre message" maxLength={400} disabled={!meInRoom || previewMode} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#20262C] outline-none placeholder:text-[#9AA0A6] disabled:cursor-not-allowed" />
          <button type="submit" aria-label="Envoyer le message" disabled={!meInRoom || previewMode || !text.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C43914] text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-35"><Send className="h-4 w-4" /></button>
        </div>
        <p className="mt-2 px-1 text-[10px] text-[#92989E]">{previewMode ? 'Les messages affichés sont fictifs.' : 'Appuyez sur Entrée pour envoyer · 400 caractères maximum'}</p>
      </form>
    </aside>
  );
}
