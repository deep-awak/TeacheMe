import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import { MessageCircle, MonitorOff, MonitorUp, Send, Users } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import type { PublicUser } from '@teachme/shared';
import type { LiveChatMessage, LiveParticipant } from '@/features/live/liveRoomTypes';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

const avatarStyles = [
  'bg-[#FDF2EE] text-[#A82E0E]',
  'bg-[#EEF2FF] text-[#4656A8]',
  'bg-[#E8F7F1] text-[#25775D]',
  'bg-[#FFF3DB] text-[#9A6311]',
];

type Props = {
  participants: LiveParticipant[];
  messages: LiveChatMessage[];
  user: PublicUser | null;
  mySocketId: string;
  isHost: boolean;
  previewMode: boolean;
  meInRoom: boolean;
  text: string;
  chatEndRef: RefObject<HTMLDivElement | null>;
  onTextChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onGrantScreen: (userId: string) => void;
  onRevokeScreen: (userId: string) => void;
};

export function LiveChatPanel({
  participants, messages, user, mySocketId, isHost, previewMode, meInRoom, text,
  chatEndRef, onTextChange, onSubmit, onGrantScreen, onRevokeScreen,
}: Props) {
  const [activePanel, setActivePanel] = useState<'participants' | 'chat'>('participants');

  useEffect(() => {
    if (activePanel !== 'chat') return;
    const chatLog = chatEndRef.current?.parentElement;
    chatLog?.scrollTo({ top: chatLog.scrollHeight, behavior: 'smooth' });
  }, [activePanel, chatEndRef, messages]);

  return (
    <aside aria-label="Panneau de réunion" className="order-2 flex min-h-0 flex-col border-t border-[#E8EAEC] bg-white md:border-l md:border-t-0">
      <div className="shrink-0 border-b border-[#E0E2E4] px-4 py-4 sm:px-5 sm:py-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {activePanel === 'participants'
              ? <Users className="h-4 w-4 text-primary" />
              : <MessageCircle className="h-4 w-4 text-primary" />}
            <h2 className="font-display text-sm font-bold text-[#16191D]">
              {activePanel === 'participants' ? 'Participants' : 'Chat en direct'}
            </h2>
          </div>
          <span className="text-xs tabular-nums text-[#7C838A]">{participants.length} dans la salle</span>
        </div>
        <div role="tablist" aria-label="Panneau de réunion" className="grid grid-cols-2 gap-2">
          <button
            type="button"
            role="tab"
            id="live-participants-tab"
            aria-selected={activePanel === 'participants'}
            aria-controls="live-participants-panel"
            onClick={() => setActivePanel('participants')}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              activePanel === 'participants'
                ? 'bg-[#C43914] text-white shadow-sm'
                : 'border border-[#E7E3DD] bg-white text-[#525C6E] hover:bg-[#F7F7F8]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Participants
          </button>
          <button
            type="button"
            role="tab"
            id="live-chat-tab"
            aria-selected={activePanel === 'chat'}
            aria-controls="live-chat-panel"
            onClick={() => setActivePanel('chat')}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              activePanel === 'chat'
                ? 'bg-[#C43914] text-white shadow-sm'
                : 'border border-[#E7E3DD] bg-white text-[#525C6E] hover:bg-[#F7F7F8]'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Chat
          </button>
        </div>
      </div>

      <div
        id="live-participants-panel"
        role="tabpanel"
        aria-labelledby="live-participants-tab"
        hidden={activePanel !== 'participants'}
        className={`min-h-0 flex-1 space-y-1 overflow-y-auto p-3 sm:p-4 ${activePanel === 'participants' ? '' : 'hidden'}`}
      >
        {participants.map((participant, index) => {
          const isCurrentUser = participant.socketId === mySocketId;
          return (
            <div key={participant.socketId} className="flex items-center gap-3 rounded-2xl bg-white px-2.5 py-2.5 transition-colors hover:bg-[#F8FAFC]">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${avatarStyles[index % avatarStyles.length]}`}>
                {initials(participant.nomComplet)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#252B31]">
                  {participant.nomComplet}{isCurrentUser ? ' (Vous)' : ''}
                </p>
                <p className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-medium ${
                  participant.isHost ? 'bg-[#FDF2EE] text-[#A82E0E]' : 'bg-[#E8F7F1] text-[#25775D]'
                }`}>
                  {participant.isHost ? 'Animateur' : 'Participant'}
                </p>
              </div>
              {participant.isSharingScreen && (
                <MonitorUp className="h-4 w-4 shrink-0 text-primary" aria-label="Partage l’écran" />
              )}
              {isHost && !participant.isHost && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => participant.canShareScreen
                    ? onRevokeScreen(participant.userId)
                    : onGrantScreen(participant.userId)}
                  disabled={previewMode}
                  aria-label={participant.canShareScreen
                    ? `Retirer le partage à ${participant.nomComplet}`
                    : `Autoriser le partage à ${participant.nomComplet}`}
                  title={participant.canShareScreen
                    ? `Retirer le partage à ${participant.nomComplet}`
                    : `Autoriser le partage à ${participant.nomComplet}`}
                  className="h-8 w-8 shrink-0 rounded-full"
                >
                  {participant.canShareScreen
                    ? <MonitorOff className="h-4 w-4" />
                    : <MonitorUp className="h-4 w-4" />}
                  <span className="sr-only">
                    {participant.canShareScreen ? 'Retirer partage' : 'Autoriser partage'}
                  </span>
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <div
        id="live-chat-panel"
        role="tabpanel"
        aria-labelledby="live-chat-tab"
        hidden={activePanel !== 'chat'}
        className={`min-h-0 flex-1 flex-col ${activePanel === 'chat' ? 'flex' : 'hidden'}`}
      >
          <div role="log" aria-label="Messages de la discussion" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-white px-4 py-4 sm:px-5">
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
                    <p className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${isMine ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md border border-white bg-white text-[#252B31] shadow-sm'}`}>{message.message}</p>
                  </div>
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
      </div>
      <form onSubmit={onSubmit} className="shrink-0 border-t border-[#E0E2E4] bg-white p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <Input
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder={previewMode ? 'Chat de démonstration' : meInRoom ? 'Écrire un message...' : 'Connexion à la salle...'}
            aria-label="Votre message"
            maxLength={400}
            disabled={!meInRoom || previewMode}
            className="min-w-0 flex-1 rounded-full bg-white"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Envoyer le message"
            disabled={!meInRoom || previewMode || !text.trim()}
            className="rounded-full"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 px-1 text-[10px] text-[#92989E]">{previewMode ? 'Les messages affichés sont fictifs.' : 'Appuyez sur Entrée pour envoyer · 400 caractères maximum'}</p>
      </form>
    </aside>
  );
}
