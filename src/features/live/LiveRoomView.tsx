import React, { useCallback, useRef, useState } from 'react';
import { Circle, Users, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import type { StudySession } from '../../../../api_teachme/packages/shared/src';
import { LiveChatPanel } from '@/features/live/LiveChatPanel';
import { LiveParticipantStage } from '@/features/live/LiveParticipantStage';
import { LiveRoomControls } from '@/features/live/LiveRoomControls';
import { useLiveRoom, type LiveChatMessage, type LiveParticipant } from '@/features/live/useLiveRoom';

const previewChatMessages: LiveChatMessage[] = [
  { id: 'preview-message-1', authorNom: 'Lova R.', authorIdentifiant: 'preview-lova', message: 'Bonjour, est-ce qu’on peut revoir la première étape ?', sentAt: new Date(Date.now() - 8 * 60_000).toISOString() },
  { id: 'preview-message-2', authorNom: 'Aina M.', authorIdentifiant: 'preview-aina', message: 'Oui, je viens de noter la méthode dans mon cahier.', sentAt: new Date(Date.now() - 5 * 60_000).toISOString() },
  { id: 'preview-message-3', authorNom: 'Vous', authorIdentifiant: 'preview-current-user', message: 'Parfait, on va faire un exemple ensemble.', sentAt: new Date(Date.now() - 2 * 60_000).toISOString() },
];

type Props = { session: StudySession; previewMode?: boolean; onClose?: () => void };

export function LiveRoomView({ session, previewMode = false, onClose }: Props) {
  const { user, closeLiveRoom, notify } = useApp();
  const [chatText, setChatText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const handleRoomError = useCallback((message: string) => notify(message, 'error'), [notify]);
  const handleSessionEnded = useCallback(() => {
    closeLiveRoom();
    notify('La session est terminée.', 'success');
  }, [closeLiveRoom, notify]);
  const room = useLiveRoom(session.id, handleRoomError, handleSessionEnded, !previewMode);
  const previewParticipants: LiveParticipant[] = [
    {
      socketId: 'preview-current-user', userId: user?.id ?? 'preview-current-user',
      identifiant: user?.identifiant ?? 'vous', nomComplet: user?.nomComplet ?? 'Vous',
      isHost: true, canShareScreen: true, isSharingScreen: false,
    },
    ...[
      ['preview-lova', 'preview-lova', 'Lova R.'],
      ['preview-aina', 'preview-aina', 'Aina M.'],
      ['preview-mika', 'preview-mika', 'Mika T.'],
    ].map(([socketId, identifiant, nomComplet]) => ({
      socketId: socketId ?? '', userId: socketId ?? '', identifiant: identifiant ?? '',
      nomComplet: nomComplet ?? '', isHost: false, canShareScreen: false, isSharingScreen: false,
    })),
  ];
  const participants = previewMode ? previewParticipants : room.participants;
  const messages = previewMode ? previewChatMessages : room.chatMessages;
  const connected = previewMode || room.connected;
  const localStream = previewMode ? null : room.localStream;
  const remoteStreams = previewMode ? {} : room.remoteStreams;
  const mySocketId = previewMode ? 'preview-current-user' : room.mySocketId;
  const micEnabled = previewMode ? false : room.micEnabled;
  const camEnabled = previewMode ? false : room.camEnabled;
  const sharingScreen = previewMode ? false : room.sharingScreen;
  const meInRoom = participants.some((participant) => participant.socketId === mySocketId);
  const isHost = previewMode || user?.id === session.animateurId;
  const canShare = Boolean(participants.find((participant) => participant.socketId === mySocketId)?.canShareScreen || isHost);
  const leaveRoom = previewMode ? onClose ?? closeLiveRoom : closeLiveRoom;

  const handleSendChat = (event: React.FormEvent) => {
    event.preventDefault();
    const message = chatText.trim();
    if (!message || !meInRoom || previewMode) return;
    room.sendChat(message);
    setChatText('');
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-white">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E7E3DD] bg-white px-4 py-2.5 sm:px-6">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A82E0E]">
              <Circle className="h-2 w-2 fill-current" />
              {previewMode ? 'Aperçu de la salle' : 'Salle en direct'}
            </span>
            <span className="truncate text-xs text-[#8A929A]">{session.matiere} · {session.classeNom}</span>
          </div>
          <h1 className="truncate text-sm font-bold text-[#14171B] sm:text-base">{session.theme}</h1>
          <p className="mt-0.5 truncate text-[11px] text-[#77808A]">
            Animée par <span className="font-semibold text-[#333A42]">{session.animateurNom}</span>
            {previewMode && <span className="hidden sm:inline"> · Démonstration sans caméra ni connexion réelle</span>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F1ED] px-2.5 py-1.5 text-[11px] font-medium text-[#525C6E] sm:px-3">
            <span className={`h-2 w-2 rounded-full ${meInRoom ? 'animate-pulse bg-[#35B58D]' : connected ? 'bg-amber-400' : 'bg-red-400'}`} />
            <span className="hidden sm:inline">{previewMode ? 'Aperçu' : meInRoom ? 'En direct' : connected ? 'Connexion' : 'Hors ligne'}</span>
            <span className="sm:hidden">{previewMode ? 'APERÇU' : meInRoom ? 'LIVE' : '...'}</span>
          </span>
          <span className="hidden items-center gap-1.5 text-xs text-[#68717B] sm:inline-flex"><Users className="h-4 w-4" /><span className="tabular-nums">{participants.length}/{session.nbPlaces}</span></span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={leaveRoom}
            aria-label={previewMode ? 'Fermer l’aperçu' : 'Quitter la salle'}
            title={previewMode ? 'Fermer l’aperçu' : 'Quitter la salle'}
            className="h-9 w-9 shrink-0 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(190px,32%)] bg-white md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-1 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Zone vidéo de la réunion" className="order-1 flex min-h-0 min-w-0 flex-col overflow-hidden px-2.5 py-4 sm:px-4 sm:py-5 lg:px-5 lg:py-6">
          <LiveParticipantStage
            participants={participants} mySocketId={mySocketId} localStream={localStream}
            remoteStreams={remoteStreams} camEnabled={camEnabled} sharingScreen={sharingScreen}
            controls={(
              <LiveRoomControls
                previewMode={previewMode} micEnabled={micEnabled} camEnabled={camEnabled}
                sharingScreen={sharingScreen} canShare={canShare} onToggleMic={room.toggleMic}
                onToggleCam={room.toggleCam}
                onToggleScreen={() => sharingScreen ? room.stopScreenShare() : void room.startScreenShare()}
                onLeave={leaveRoom}
              />
            )}
          />
        </section>
        <LiveChatPanel
          participants={participants} messages={messages} user={user} mySocketId={mySocketId}
          isHost={isHost} onGrantScreen={room.grantScreen} onRevokeScreen={room.revokeScreen}
          previewMode={previewMode} meInRoom={meInRoom} text={chatText} chatEndRef={chatEndRef}
          onTextChange={setChatText} onSubmit={handleSendChat}
        />
      </div>
    </div>
  );
}
