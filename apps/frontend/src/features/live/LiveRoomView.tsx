import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Circle, Users } from 'lucide-react';
import { Button } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import type { StudySession } from '@teachme/shared';
import { LiveChatPanel } from '@/features/live/LiveChatPanel';
import { LiveParticipantStage } from '@/features/live/LiveParticipantStage';
import { LiveRoomControls } from '@/features/live/LiveRoomControls';
import { useLiveRoom, type LiveChatMessage, type LiveParticipant } from '@/features/live/useLiveRoom';

const previewChatMessages: LiveChatMessage[] = [
  { id: 'preview-message-1', authorNom: 'Lova R.', authorIdentifiant: 'preview-lova', message: 'Bonjour, est-ce qu’on peut revoir la première étape ?', sentAt: new Date(Date.now() - 8 * 60_000).toISOString() },
  { id: 'preview-message-2', authorNom: 'Aina M.', authorIdentifiant: 'preview-aina', message: 'Oui, je viens de noter la méthode dans mon cahier.', sentAt: new Date(Date.now() - 5 * 60_000).toISOString() },
  { id: 'preview-message-3', authorNom: 'Vous', authorIdentifiant: 'preview-current-user', message: 'Parfait, on va faire un exemple ensemble.', sentAt: new Date(Date.now() - 2 * 60_000).toISOString() },
];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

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

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const handleSendChat = (event: React.FormEvent) => {
    event.preventDefault();
    const message = chatText.trim();
    if (!message || !meInRoom || previewMode) return;
    room.sendChat(message);
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-[100] h-screen h-[100dvh] overflow-hidden bg-[#08090B]">
      <div className="flex h-full w-full flex-col overflow-hidden">
        <header className="flex min-h-[68px] shrink-0 items-center justify-between gap-3 bg-[#08090B] px-4 py-3 text-white sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">T</div>
            <span className="hidden text-lg font-bold tracking-tight sm:inline">Teach<span className="text-[#E45A38]">Me</span></span>
            <div className="hidden h-9 w-px bg-white/15 md:block" />
            <div className="hidden min-w-0 md:block">
              <p className="truncate text-[11px] text-white/55">{session.matiere} · {session.classeNom}</p>
              <p className="max-w-[360px] truncate text-sm font-medium">{session.theme}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-medium sm:px-3">
              <span className={`h-2 w-2 rounded-full ${meInRoom ? 'animate-pulse bg-[#5DDBB4]' : connected ? 'bg-amber-300' : 'bg-red-400'}`} />
              <span className="hidden sm:inline">{previewMode ? 'Aperçu' : meInRoom ? 'En direct' : connected ? 'Connexion à la salle' : 'Hors ligne'}</span>
              <span className="sm:hidden">{previewMode ? 'APERÇU' : meInRoom ? 'LIVE' : '...'}</span>
            </span>
            <span className="hidden items-center gap-1.5 text-xs text-white/75 sm:inline-flex"><Users className="h-4 w-4" /><span className="tabular-nums">{participants.length}/{session.nbPlaces}</span></span>
            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#FDF2EE] text-xs font-bold text-[#A82E0E] sm:flex">{initials(user?.nomComplet ?? 'Élève')}</div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={leaveRoom}
              aria-label={previewMode ? 'Fermer l’aperçu' : 'Quitter la salle'}
              className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{previewMode ? 'Fermer' : 'Quitter'}</span>
            </Button>
          </div>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(220px,38dvh)] bg-white lg:grid-cols-[minmax(320px,360px)_minmax(0,1fr)] lg:grid-rows-1">
          <LiveChatPanel
            participants={participants} messages={messages} user={user} mySocketId={mySocketId}
            previewMode={previewMode} meInRoom={meInRoom} text={chatText} chatEndRef={chatEndRef}
            onTextChange={setChatText} onSubmit={handleSendChat}
          />
          <main className="order-1 flex min-h-0 min-w-0 flex-col overflow-hidden p-3 sm:p-5 lg:order-2 lg:p-6">
            <div className="mb-3 flex shrink-0 flex-col justify-between gap-2 sm:mb-4 sm:flex-row sm:items-end">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A82E0E]"><Circle className="h-2 w-2 fill-current" />{previewMode ? 'Aperçu de la salle' : 'Salle en direct'}</span>
                  <span className="text-xs text-[#8A929A]">{session.matiere} · {session.classeNom}</span>
                </div>
                <h1 className="truncate text-xl font-bold tracking-tight text-[#14171B] sm:text-2xl">{session.theme}</h1>
                <p className="mt-1 text-xs text-[#77808A]">Animée par <span className="font-semibold text-[#333A42]">{session.animateurNom}</span></p>
                {previewMode && <p className="mt-2 text-xs font-medium text-[#A82E0E]">Interface de démonstration · aucune caméra ni connexion réelle n’est activée.</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs text-[#68717B]"><Users className="h-4 w-4" /><span className="tabular-nums">{participants.length} participant(s)</span></div>
            </div>
            <LiveParticipantStage
              participants={participants} mySocketId={mySocketId} localStream={localStream}
              remoteStreams={remoteStreams} user={user} isHost={isHost} camEnabled={camEnabled}
              sharingScreen={sharingScreen} previewMode={previewMode}
              onGrantScreen={room.grantScreen} onRevokeScreen={room.revokeScreen}
            />
            <LiveRoomControls
              previewMode={previewMode} micEnabled={micEnabled} camEnabled={camEnabled}
              sharingScreen={sharingScreen} canShare={canShare} onToggleMic={room.toggleMic}
              onToggleCam={room.toggleCam}
              onToggleScreen={() => sharingScreen ? room.stopScreenShare() : void room.startScreenShare()}
            />
          </main>
        </div>
      </div>
    </div>
  );
}
