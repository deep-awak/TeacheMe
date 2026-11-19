import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui';
import type { PublicUser } from '@teachme/shared';
import type { LiveParticipant } from '@/features/live/liveRoomTypes';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

function VideoFeed({ stream, muted = false, name }: { stream: MediaStream | null; muted?: boolean; name: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);
  if (!stream) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#10141A] text-white">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FDF2EE] text-2xl font-semibold text-[#A82E0E]">{initials(name)}</div>
        <span className="text-xs text-white/60">Caméra désactivée · Mode audio</span>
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
  user: PublicUser | null;
  isHost: boolean;
  camEnabled: boolean;
  sharingScreen: boolean;
  previewMode: boolean;
  onGrantScreen: (userId: string) => void;
  onRevokeScreen: (userId: string) => void;
};

export function LiveParticipantStage({
  participants, mySocketId, localStream, remoteStreams, user, isHost,
  camEnabled, sharingScreen, previewMode, onGrantScreen, onRevokeScreen,
}: Props) {
  const columns = participants.length <= 1 ? 'grid-cols-1' : participants.length <= 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 2xl:grid-cols-3';
  return (
    <section aria-label="Vidéos des participants" className="min-h-0 flex-1 overflow-y-auto">
      <div className={`grid min-h-full auto-rows-fr gap-3 xl:gap-4 ${columns}`}>
        <article className="relative min-h-[200px] overflow-hidden rounded-[22px] bg-[#10141A] shadow-sm">
          <div className="absolute inset-0">
            <VideoFeed stream={localStream} muted name={user?.nomComplet ?? 'Vous'} />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-3 pt-10 text-white">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user?.nomComplet} <span className="font-normal text-white/65">(Vous)</span></p>
                <p className="mt-0.5 text-[11px] text-white/65">{isHost ? 'Animateur' : 'Participant'}</p>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[10px]">{sharingScreen ? 'Partage d’écran' : camEnabled ? 'Caméra active' : 'Caméra coupée'}</span>
            </div>
          </div>
        </article>
        {participants.filter((participant) => participant.socketId !== mySocketId).map((peer) => (
          <article key={peer.socketId} className="relative min-h-[200px] overflow-hidden rounded-[22px] bg-[#10141A] shadow-sm">
            <div className="absolute inset-0">
              <VideoFeed stream={remoteStreams[peer.socketId] ?? null} name={peer.nomComplet} />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 pb-3 pt-10 text-white">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{peer.nomComplet}</p>
                  <p className="mt-0.5 text-[11px] text-white/65">{peer.isHost ? 'Animateur' : 'Participant'}</p>
                </div>
                {isHost && !peer.isHost && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => peer.canShareScreen ? onRevokeScreen(peer.userId) : onGrantScreen(peer.userId)}
                    disabled={previewMode}
                    className="shrink-0 rounded-full bg-white/15 text-[10px] text-white hover:bg-white/25 hover:text-white"
                  >
                    {peer.canShareScreen ? 'Retirer partage' : 'Autoriser partage'}
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

