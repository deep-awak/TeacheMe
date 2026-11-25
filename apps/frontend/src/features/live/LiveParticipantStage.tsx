import { useEffect, useRef, type ReactNode } from 'react';
import type { LiveParticipant } from '@/features/live/liveRoomTypes';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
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
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);
  if (!stream) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#252A33] via-[#171A20] to-[#0E1014] text-white">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[#FDF2EE] text-2xl font-semibold text-[#A82E0E] shadow-[0_0_38px_rgba(253,242,238,0.2)]">
          <span className="absolute -inset-2 rounded-full bg-[#FDF2EE]/10 blur-xl" aria-hidden="true" />
          <span className="relative">{initials(name)}</span>
        </div>
        <span className="text-xs text-white/65">Caméra désactivée · Mode audio</span>
      </div>
    );
  }
  return <video ref={videoRef} autoPlay playsInline muted={muted} className="absolute inset-0 h-full w-full object-cover" />;
}

type Props = {
  participants: LiveParticipant[];
  mySocketId: string;
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  camEnabled: boolean;
  sharingScreen: boolean;
  controls: ReactNode;
};

export function LiveParticipantStage({
  participants, mySocketId, localStream, remoteStreams,
  camEnabled, sharingScreen, controls,
}: Props) {
  const featured = participants.find((participant) => participant.isHost)
    ?? participants.find((participant) => participant.socketId === mySocketId)
    ?? participants[0];
  const featuredStream = featured
    ? featured.socketId === mySocketId ? localStream : remoteStreams[featured.socketId] ?? null
    : null;

  return (
    <section aria-label="Vidéo de l’animateur" className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <article className="relative min-h-[120px] flex-1 overflow-hidden rounded-3xl bg-gradient-to-br from-[#252A33] via-[#171A20] to-[#0E1014] shadow-lg sm:min-h-[140px] lg:min-h-[220px]">
        <div className="absolute inset-0">
          {featured ? (
            <VideoFeed
              stream={featuredStream}
              muted={featured.socketId === mySocketId}
              name={featured.nomComplet}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-white">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                <span className="h-3 w-3 animate-pulse rounded-full bg-primary" />
              </div>
              <span className="text-sm text-white/70">En attente des participants…</span>
            </div>
          )}
          {featured && (
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-3 pt-10 text-white sm:px-5 sm:pb-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {featured.nomComplet}
                  {featured.socketId === mySocketId && <span className="font-normal text-white/65"> (Vous)</span>}
                </p>
                <p className="mt-0.5 text-[11px] text-white/65">{featured.isHost ? 'Animateur' : 'Participant'}</p>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[10px]">
                {featured.socketId === mySocketId
                  ? sharingScreen ? 'Partage d’écran' : camEnabled ? 'Caméra active' : 'Caméra coupée'
                  : 'Dans la salle'}
              </span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center px-2 sm:bottom-4">
            {controls}
          </div>
        </div>
      </article>
    </section>
  );
}

