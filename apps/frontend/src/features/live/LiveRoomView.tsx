import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Circle,
  MessageCircle,
  Mic,
  MicOff,
  MonitorUp,
  Send,
  Shield,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { StudySession } from '../../shared/schemas';
import { useLiveRoom, type LiveChatMessage, type LiveParticipant } from './useLiveRoom';

const previewChatMessages: LiveChatMessage[] = [
  {
    id: 'preview-message-1',
    authorNom: 'Lova R.',
    authorIdentifiant: 'preview-lova',
    message: 'Bonjour, est-ce qu’on peut revoir la première étape ?',
    sentAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: 'preview-message-2',
    authorNom: 'Aina M.',
    authorIdentifiant: 'preview-aina',
    message: 'Oui, je viens de noter la méthode dans mon cahier.',
    sentAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  },
  {
    id: 'preview-message-3',
    authorNom: 'Vous',
    authorIdentifiant: 'preview-current-user',
    message: 'Parfait, on va faire un exemple ensemble.',
    sentAt: new Date(Date.now() - 2 * 60_000).toISOString(),
  },
];

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

function VideoFeed({
  stream,
  muted = false,
  name,
}: {
  stream: MediaStream | null;
  muted?: boolean;
  name: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#10141A] text-white">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FDF2EE] text-2xl font-semibold text-[#A82E0E]">
          {initials(name)}
        </div>
        <span className="text-xs text-white/60">Caméra désactivée · Mode audio</span>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}

export function LiveRoomView({
  session,
  previewMode = false,
  onClose,
}: {
  session: StudySession;
  previewMode?: boolean;
  onClose?: () => void;
}) {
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
      socketId: 'preview-current-user',
      userId: user?.id ?? 'preview-current-user',
      identifiant: user?.identifiant ?? 'vous',
      nomComplet: user?.nomComplet ?? 'Vous',
      isHost: true,
      canShareScreen: true,
      isSharingScreen: false,
    },
    ...[
      ['preview-lova', 'preview-lova', 'Lova R.'],
      ['preview-aina', 'preview-aina', 'Aina M.'],
      ['preview-mika', 'preview-mika', 'Mika T.'],
    ].map(([socketId, identifiant, nomComplet]) => ({
      socketId: socketId ?? '',
      userId: socketId ?? '',
      identifiant: identifiant ?? '',
      nomComplet: nomComplet ?? '',
      isHost: false,
      canShareScreen: false,
      isSharingScreen: false,
    })),
  ];
  const participants = previewMode ? previewParticipants : room.participants;
  const chatMessages = previewMode ? previewChatMessages : room.chatMessages;
  const connected = previewMode || room.connected;
  const localStream = previewMode ? null : room.localStream;
  const remoteStreams: Record<string, MediaStream> = previewMode ? {} : room.remoteStreams;
  const mySocketId = previewMode ? 'preview-current-user' : room.mySocketId;
  const micEnabled = previewMode ? false : room.micEnabled;
  const camEnabled = previewMode ? false : room.camEnabled;
  const sharingScreen = previewMode ? false : room.sharingScreen;
  const {
    toggleMic,
    toggleCam,
    startScreenShare,
    stopScreenShare,
    grantScreen,
    revokeScreen,
    sendChat,
  } = room;

  const meInRoom = participants.find((participant) => participant.socketId === mySocketId);
  const isHost = previewMode || user?.id === session.animateurId;
  const canShare = Boolean(meInRoom?.canShareScreen || isHost);
  const leaveRoom = previewMode ? onClose ?? closeLiveRoom : closeLiveRoom;
  const participantGridColumns =
    participants.length <= 1
      ? 'grid-cols-1'
      : participants.length <= 4
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-2 2xl:grid-cols-3';

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages]);

  const handleSendChat = (event: React.FormEvent) => {
    event.preventDefault();
    const message = chatText.trim();
    if (!message || !meInRoom || previewMode) return;
    sendChat(message);
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-[100] h-screen h-[100dvh] overflow-hidden bg-[#08090B]">
      <div className="flex h-full w-full flex-col overflow-hidden">
        <header className="flex min-h-[68px] shrink-0 items-center justify-between gap-3 bg-[#08090B] px-4 py-3 text-white sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C43914] text-lg font-bold text-white">
              T
            </div>
            <span className="hidden text-lg font-bold tracking-tight sm:inline">
              Teach<span className="text-[#E45A38]">Me</span>
            </span>
            <div className="hidden h-9 w-px bg-white/15 md:block" />
            <div className="hidden min-w-0 md:block">
              <p className="truncate text-[11px] text-white/55">
                {session.matiere} · {session.classeNom}
              </p>
              <p className="max-w-[360px] truncate text-sm font-medium">{session.theme}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-medium sm:px-3">
              <span
                className={`h-2 w-2 rounded-full ${
                  meInRoom ? 'animate-pulse bg-[#5DDBB4]' : connected ? 'bg-amber-300' : 'bg-red-400'
                }`}
              />
              <span className="hidden sm:inline">
                {previewMode ? 'Aperçu' : meInRoom ? 'En direct' : connected ? 'Connexion à la salle' : 'Hors ligne'}
              </span>
              <span className="sm:hidden">{previewMode ? 'APERÇU' : meInRoom ? 'LIVE' : '...'}</span>
            </span>
            <span className="hidden items-center gap-1.5 text-xs text-white/75 sm:inline-flex">
              <Users className="h-4 w-4" />
              <span className="tabular-nums">{participants.length}/{session.nbPlaces}</span>
            </span>
            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#FDF2EE] text-xs font-bold text-[#A82E0E] sm:flex">
              {initials(user?.nomComplet ?? 'Élève')}
            </div>
            <button
              type="button"
              onClick={leaveRoom}
              aria-label={previewMode ? 'Fermer l’aperçu' : 'Quitter la salle'}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-2 text-xs font-medium transition hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{previewMode ? 'Fermer' : 'Quitter'}</span>
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(220px,38dvh)] bg-white lg:grid-cols-[minmax(320px,360px)_minmax(0,1fr)] lg:grid-rows-1">
          <aside className="order-2 flex min-h-0 flex-col border-t border-[#E8EAEC] bg-[#F1F1F1] lg:order-1 lg:border-r lg:border-t-0">
            <div className="shrink-0 border-b border-[#E0E2E4] px-4 py-3 sm:px-5 sm:py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#12161A] shadow-sm">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-[#16191D]">
                      Chat en direct
                    </h2>
                    <p className="text-[11px] text-[#7C838A]">Tous les participants peuvent écrire</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-medium text-[#555D65] shadow-sm">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${meInRoom ? 'bg-[#35B58D]' : 'bg-[#A4AAB0]'}`}
                  />
                  {previewMode ? 'Mode aperçu' : meInRoom ? 'Connecté' : 'Connexion'}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex -space-x-2">
                  {participants.slice(0, 5).map((participant) => (
                    <span
                      key={participant.socketId}
                      title={participant.nomComplet}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F1F1F1] bg-[#FDF2EE] text-[9px] font-bold text-[#A82E0E]"
                    >
                      {initials(participant.nomComplet)}
                    </span>
                  ))}
                  {participants.length > 5 && (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#F1F1F1] bg-white text-[9px] font-semibold text-[#4C555E]">
                      +{participants.length - 5}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#68717A]">
                  {participants.length} en salle
                </span>
              </div>
            </div>

            <div
              role="log"
              aria-label="Messages de la discussion"
              aria-live="polite"
              className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5"
            >
              {chatMessages.length === 0 ? (
                <div className="flex h-full min-h-[140px] flex-col items-center justify-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#838C94] shadow-sm">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-[#394149]">
                    La discussion commence ici
                  </p>
                  <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-[#858C93]">
                    Posez une question ou partagez une idée avec les participants.
                  </p>
                </div>
              ) : (
                chatMessages.map((message) => {
                  const isMine = previewMode
                    ? message.authorIdentifiant === 'preview-current-user'
                    : message.authorIdentifiant === user?.identifiant;
                  return (
                    <div
                      key={message.id}
                      className={`flex items-end gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                          isMine ? 'bg-[#10141A] text-white' : 'bg-white text-[#343B42]'
                        }`}
                      >
                        {initials(message.authorNom)}
                      </span>
                      <div
                        className={`flex max-w-[82%] flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div className="mb-1 flex items-center gap-2 px-1 text-[10px] text-[#818990]">
                          <span className="font-semibold text-[#4D555D]">
                            {isMine ? 'Vous' : message.authorNom}
                          </span>
                          <time dateTime={message.sentAt}>
                            {new Date(message.sentAt).toLocaleTimeString('fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </time>
                        </div>
                        <p
                          className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                            isMine
                              ? 'rounded-br-md bg-[#C43914] text-white'
                              : 'rounded-bl-md border border-white bg-white text-[#252B31] shadow-sm'
                          }`}
                        >
                          {message.message}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSendChat}
              className="shrink-0 border-t border-[#E0E2E4] bg-[#F1F1F1] p-3 sm:p-4"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-[#E0E2E4] bg-white p-1.5 pl-3 shadow-sm focus-within:border-[#C43914]">
                <input
                  type="text"
                  value={chatText}
                  onChange={(event) => setChatText(event.target.value)}
                  placeholder={previewMode ? 'Chat de démonstration' : meInRoom ? 'Écrire un message...' : 'Connexion à la salle...'}
                  aria-label="Votre message"
                  maxLength={400}
                  disabled={!meInRoom || previewMode}
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#20262C] outline-none placeholder:text-[#9AA0A6] disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  aria-label="Envoyer le message"
                  disabled={!meInRoom || previewMode || !chatText.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C43914] text-white transition hover:bg-[#A82E0E] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 px-1 text-[10px] text-[#92989E]">
                {previewMode ? 'Les messages affichés sont fictifs.' : 'Appuyez sur Entrée pour envoyer · 400 caractères maximum'}
              </p>
            </form>
          </aside>

          <main className="order-1 flex min-h-0 min-w-0 flex-col overflow-hidden p-3 sm:p-5 lg:order-2 lg:p-6">
            <div className="mb-3 flex shrink-0 flex-col justify-between gap-2 sm:mb-4 sm:flex-row sm:items-end">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF2EE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A82E0E]">
                    <Circle className="h-2 w-2 fill-current" />
                    {previewMode ? 'Aperçu de la salle' : 'Salle en direct'}
                  </span>
                  <span className="text-xs text-[#8A929A]">
                    {session.matiere} · {session.classeNom}
                  </span>
                </div>
                <h1 className="truncate text-xl font-bold tracking-tight text-[#14171B] sm:text-2xl">
                  {session.theme}
                </h1>
                <p className="mt-1 text-xs text-[#77808A]">
                  Animée par <span className="font-semibold text-[#333A42]">{session.animateurNom}</span>
                </p>
                {previewMode && <p className="mt-2 text-xs font-medium text-[#A82E0E]">Interface de démonstration · aucune caméra ni connexion réelle n’est activée.</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2 text-xs text-[#68717B]">
                <Users className="h-4 w-4" />
                <span className="tabular-nums">{participants.length} participant(s)</span>
              </div>
            </div>

            <section aria-label="Vidéos des participants" className="min-h-0 flex-1 overflow-y-auto">
              <div className={`grid min-h-full auto-rows-fr gap-3 xl:gap-4 ${participantGridColumns}`}>
                <article className="relative min-h-[200px] overflow-hidden rounded-[22px] bg-[#10141A] shadow-sm">
                  <div className="absolute inset-0">
                    <VideoFeed stream={localStream} muted name={user?.nomComplet ?? 'Vous'} />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-3 pt-10 text-white">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {user?.nomComplet} <span className="font-normal text-white/65">(Vous)</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-white/65">
                          {isHost ? 'Animateur' : 'Participant'}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[10px]">
                        {sharingScreen ? 'Partage d’écran' : camEnabled ? 'Caméra active' : 'Caméra coupée'}
                      </span>
                    </div>
                  </div>
                </article>

                {participants
                  .filter((participant) => participant.socketId !== mySocketId)
                  .map((peer) => (
                    <article
                      key={peer.socketId}
                      className="relative min-h-[200px] overflow-hidden rounded-[22px] bg-[#10141A] shadow-sm"
                    >
                      <div className="absolute inset-0">
                        <VideoFeed
                          stream={remoteStreams[peer.socketId] ?? null}
                          name={peer.nomComplet}
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-3 pt-10 text-white">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{peer.nomComplet}</p>
                            <p className="mt-0.5 text-[11px] text-white/65">
                              {peer.isHost ? 'Animateur' : 'Participant'}
                            </p>
                          </div>
                          {isHost && !peer.isHost && (
                            <button
                              type="button"
                              onClick={() =>
                                peer.canShareScreen
                                  ? revokeScreen(peer.userId)
                                  : grantScreen(peer.userId)
                              }
                              disabled={previewMode}
                              className="shrink-0 rounded-full bg-white/15 px-2.5 py-1.5 text-[10px] font-medium transition hover:bg-white/25"
                            >
                              {peer.canShareScreen ? 'Retirer partage' : 'Autoriser partage'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
              </div>
            </section>

            <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-[22px] bg-[#08090B] p-2.5 text-white shadow-lg sm:mt-4 sm:gap-3 sm:p-3">
              <button
                type="button"
                onClick={toggleMic}
                disabled={previewMode}
                aria-label={micEnabled ? 'Couper le micro' : 'Activer le micro'}
                aria-pressed={micEnabled}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition sm:px-4 ${
                  micEnabled ? 'bg-white/10 hover:bg-white/20' : 'bg-[#C43914] hover:bg-[#A82E0E]'
                }`}
              >
                {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span className="hidden sm:inline">{micEnabled ? 'Micro actif' : 'Micro coupé'}</span>
              </button>
              <button
                type="button"
                onClick={toggleCam}
                disabled={previewMode}
                aria-label={camEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}
                aria-pressed={camEnabled}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition sm:px-4 ${
                  camEnabled ? 'bg-white/10 hover:bg-white/20' : 'bg-[#C43914] hover:bg-[#A82E0E]'
                }`}
              >
                {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                <span className="hidden sm:inline">
                  {camEnabled ? 'Caméra active' : 'Caméra coupée'}
                </span>
              </button>
              {canShare ? (
                <button
                  type="button"
                  onClick={() => sharingScreen ? stopScreenShare() : void startScreenShare()}
                  disabled={previewMode}
                  className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-white transition sm:px-4 ${
                    sharingScreen ? 'bg-[#A82E0E]' : 'bg-[#C43914] hover:bg-[#A82E0E]'
                  }`}
                >
                  <MonitorUp className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {sharingScreen ? 'Arrêter le partage' : 'Partager l’écran'}
                  </span>
                  <span className="sm:hidden">Écran</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 text-[10px] text-white/55">
                  <Shield className="h-3.5 w-3.5" />
                  Partage réservé à l’animateur
                </span>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
