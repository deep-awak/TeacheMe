import { Mic, MicOff, MonitorUp, Shield, Video, VideoOff } from 'lucide-react';
import { Button } from '@/components/ui';

type Props = {
  previewMode: boolean;
  micEnabled: boolean;
  camEnabled: boolean;
  sharingScreen: boolean;
  canShare: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreen: () => void;
};

export function LiveRoomControls({
  previewMode, micEnabled, camEnabled, sharingScreen, canShare,
  onToggleMic, onToggleCam, onToggleScreen,
}: Props) {
  return (
    <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-2 rounded-[22px] bg-[#08090B] p-2.5 text-white shadow-lg sm:mt-4 sm:gap-3 sm:p-3">
      <Button
        type="button"
        variant={micEnabled ? 'ghost' : 'default'}
        onClick={onToggleMic}
        disabled={previewMode}
        aria-label={micEnabled ? 'Couper le micro' : 'Activer le micro'}
        aria-pressed={micEnabled}
        className={`h-11 rounded-full px-3.5 text-xs font-medium sm:px-4 ${
          micEnabled ? 'bg-white/10 text-white hover:bg-white/20 hover:text-white' : ''
        }`}
      >
        {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        <span className="hidden sm:inline">{micEnabled ? 'Micro actif' : 'Micro coupé'}</span>
      </Button>
      <Button
        type="button"
        variant={camEnabled ? 'ghost' : 'default'}
        onClick={onToggleCam}
        disabled={previewMode}
        aria-label={camEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}
        aria-pressed={camEnabled}
        className={`h-11 rounded-full px-3.5 text-xs font-medium sm:px-4 ${
          camEnabled ? 'bg-white/10 text-white hover:bg-white/20 hover:text-white' : ''
        }`}
      >
        {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        <span className="hidden sm:inline">{camEnabled ? 'Caméra active' : 'Caméra coupée'}</span>
      </Button>
      {canShare ? (
        <Button
          type="button"
          onClick={onToggleScreen}
          disabled={previewMode}
          className={`h-11 rounded-full px-3.5 text-xs font-medium text-white sm:px-4 ${
            sharingScreen ? 'bg-[#A82E0E]' : ''
          }`}
        >
          <MonitorUp className="h-4 w-4" />
          <span className="hidden sm:inline">{sharingScreen ? 'Arrêter le partage' : 'Partager l’écran'}</span>
          <span className="sm:hidden">Écran</span>
        </Button>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2 text-[10px] text-white/55">
          <Shield className="h-3.5 w-3.5" />
          Partage réservé à l’animateur
        </span>
      )}
    </div>
  );
}

