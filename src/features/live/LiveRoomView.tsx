import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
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
import { useLiveRoom } from './useLiveRoom';

function VideoFeed({ stream, muted = false }: { stream: MediaStream | null; muted?: boolean }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#1E2430] text-[#9AA3B2] text-xs">
        Caméra désactivée / Mode audio
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className="w-full h-full object-cover"
    />
  );
}

export function LiveRoomView({ session }: { session: StudySession }) {
  const { user, closeLiveRoom, notify } = useApp();
  const [chatText, setChatText] = useState('');

  const {
    connected,
    participants,
    chatMessages,
    micEnabled,
    camEnabled,
    sharingScreen,
    localStream,
    remoteStreams,
    mySocketId,
    toggleMic,
    toggleCam,
    startScreenShare,
    stopScreenShare,
    grantScreen,
    revokeScreen,
    sendChat,
  } = useLiveRoom(session.id, (msg) => notify(msg, 'error'));

  const meInRoom = participants.find((p) => p.socketId === mySocketId);
  const isHost = user?.id === session.animateurId;
  const canShare = Boolean(meInRoom?.canShareScreen || isHost);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    sendChat(chatText.trim());
    setChatText('');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col">
      {/* Live Top Bar */}
      <header className="bg-white border-b border-[#E7E3DD] px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={closeLiveRoom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E7E3DD] hover:bg-[#F3F1ED] text-xs font-medium text-[#1E2430] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quitter la salle</span>
          </button>
          <div className="min-w-0">
            <p className="text-xs text-[#525C6E] truncate">
              {session.matiere} · {session.classeNom} · Animateur : {session.animateurNom}
            </p>
            <h1 className="font-display font-semibold text-base text-[#1E2430] truncate">
              {session.theme}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1E2430]">
            <span
              className={`h-2 w-2 rounded-full ${connected ? 'bg-[#1E7F5C]' : 'bg-[#D98218]'}`}
            />
            <span>{connected ? 'Socket.IO connecté' : 'Connexion...'}</span>
          </span>
          <span aria-hidden="true" className="text-[#788296]">·</span>
          <span className="inline-flex items-center gap-1 text-[#525C6E] tabular-nums">
            <Users className="h-3.5 w-3.5" />
            {participants.length}/{session.nbPlaces}
          </span>
        </div>
      </header>

      {/* Main Live Stage + Chat/Participants */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Video Grid & Controls */}
        <section className="lg:col-span-8 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {/* Local Participant Tile */}
            <div className="bg-white rounded-2xl border border-[#E7E3DD] overflow-hidden flex flex-col">
              <div className="aspect-video bg-[#1E2430] relative">
                <VideoFeed stream={localStream} muted />
              </div>
              <div className="px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#1E2430] truncate">
                  {user?.nomComplet} (Vous){isHost ? ' · Animateur' : ''}
                </span>
                <span className="text-[#525C6E]">
                  {sharingScreen ? 'Partage d’écran actif' : camEnabled ? 'Caméra active' : 'Audio / Écoute'}
                </span>
              </div>
            </div>

            {/* Remote Peer Tiles */}
            {participants
              .filter((p) => p.socketId !== mySocketId)
              .map((peer) => (
                <div
                  key={peer.socketId}
                  className="bg-white rounded-2xl border border-[#E7E3DD] overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-[#1E2430]">
                    <VideoFeed stream={remoteStreams[peer.socketId] ?? null} />
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1E2430] truncate">
                      {peer.nomComplet}
                      {peer.isHost ? ' · Animateur' : ''}
                    </span>
                    {isHost && !peer.isHost && (
                      <button
                        type="button"
                        onClick={() =>
                          peer.canShareScreen ? revokeScreen(peer.userId) : grantScreen(peer.userId)
                        }
                        className="text-[11px] font-medium text-[#C43914] hover:underline whitespace-nowrap shrink-0"
                      >
                        {peer.canShareScreen ? 'Retirer partage' : 'Autoriser partage'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>

          {/* Media Toolbar */}
          <div className="bg-white rounded-2xl border border-[#E7E3DD] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMic}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  micEnabled
                    ? 'border-[#E7E3DD] bg-white text-[#1E2430] hover:bg-[#F3F1ED]'
                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span>{micEnabled ? 'Micro actif' : 'Micro coupé'}</span>
              </button>

              <button
                type="button"
                onClick={toggleCam}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  camEnabled
                    ? 'border-[#E7E3DD] bg-white text-[#1E2430] hover:bg-[#F3F1ED]'
                    : 'border-[#E7E3DD] bg-[#F3F1ED] text-[#525C6E]'
                }`}
              >
                {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                <span>{camEnabled ? 'Caméra active' : 'Caméra coupée'}</span>
              </button>
            </div>

            <div>
              {canShare ? (
                <button
                  type="button"
                  onClick={() => (sharingScreen ? stopScreenShare() : void startScreenShare())}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    sharingScreen
                      ? 'bg-[#1E7F5C] text-white'
                      : 'bg-[#C43914] hover:bg-[#A82E0E] text-white'
                  }`}
                >
                  <MonitorUp className="h-4 w-4" />
                  <span>{sharingScreen ? 'Arrêter le partage' : 'Partager mon écran'}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#525C6E]">
                  <Shield className="h-3.5 w-3.5 text-[#788296]" />
                  Partage d’écran réservé à l’animateur (RG-12)
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Participants + Live Chat */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E7E3DD] flex flex-col h-[520px] lg:h-auto">
          <div className="px-5 py-3.5 border-b border-[#E7E3DD]">
            <h2 className="font-display font-semibold text-sm text-[#1E2430]">
              Discussion de la séance
            </h2>
            <p className="text-xs text-[#525C6E]">
              Échangez vos questions sans couper la parole.
            </p>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {chatMessages.length === 0 ? (
              <p className="text-xs text-[#788296] text-center py-8">
                Aucun message pour le moment. Dites bonjour au groupe !
              </p>
            ) : (
              chatMessages.map((m) => (
                <div key={m.id} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px] text-[#525C6E]">
                    <strong className="text-[#1E2430]">{m.authorNom}</strong>
                    <span className="font-mono tabular-nums">
                      {new Date(m.sentAt).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-[#1E2430] bg-[#FAF9F7] rounded-lg px-3 py-2 border border-[#E7E3DD]">
                    {m.message}
                  </p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-3 border-t border-[#E7E3DD] flex items-center gap-2">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Poser une question..."
              className="flex-1 rounded-lg border border-[#E7E3DD] bg-[#FAF9F7] px-3 py-2 text-sm focus:outline-none focus:border-[#C43914]"
            />
            <button
              type="submit"
              aria-label="Envoyer"
              className="p-2.5 rounded-lg bg-[#C43914] hover:bg-[#A82E0E] text-white shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
