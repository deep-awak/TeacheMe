import { Mic, MicOff, MonitorUp, PhoneOff, Video, VideoOff } from 'lucide-react';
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
  onLeave: () => void;
};

export function LiveRoomControls({
  previewMode, micEnabled, camEnabled, sharingScreen, canShare,
  onToggleMic, onToggleCam, onToggleScreen, onLeave,
}: Props) {
  return (
    <div className="flex max-w-full shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/70 bg-white/75 p-1.5 text-[#333A42] shadow-lg backdrop-blur-md sm:gap-2 sm:p-2">
      <Button
        type="button"
        variant="ghost"
        onClick={onToggleMic}
        disabled={previewMode}
        aria-label={micEnabled ? 'Couper le micro' : 'Activer le micro'}
        title={micEnabled ? 'Couper le micro' : 'Activer le micro'}
        aria-pressed={micEnabled}
        className={`h-10 w-10 rounded-full p-0 sm:h-11 sm:w-11 ${
          !micEnabled ? 'bg-[#FDF2EE] text-[#A82E0E] hover:bg-[#FBE7DF]' : 'hover:bg-[#F3F1ED]'
        }`}
      >
        {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={onToggleCam}
        disabled={previewMode}
        aria-label={camEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}
        title={camEnabled ? 'Désactiver la caméra' : 'Activer la caméra'}
        aria-pressed={camEnabled}
        className={`h-10 w-10 rounded-full p-0 sm:h-11 sm:w-11 ${
          !camEnabled ? 'bg-[#FDF2EE] text-[#A82E0E] hover:bg-[#FBE7DF]' : 'hover:bg-[#F3F1ED]'
        }`}
      >
        {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={onToggleScreen}
        disabled={previewMode || !canShare}
        aria-label={sharingScreen ? 'Arrêter le partage d’écran' : canShare ? 'Partager l’écran' : 'Partage d’écran réservé à l’animateur'}
        title={sharingScreen ? 'Arrêter le partage d’écran' : canShare ? 'Partager l’écran' : 'Partage réservé à l’animateur'}
        aria-pressed={sharingScreen}
        className={`h-10 w-10 rounded-full p-0 sm:h-11 sm:w-11 ${sharingScreen ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'hover:bg-[#F3F1ED]'}`}
      >
        <MonitorUp className="h-4 w-4" />
      </Button>
      <span className="mx-0.5 h-7 w-px bg-[#E7E3DD] sm:mx-1" aria-hidden="true" />
      <Button
        type="button"
        variant="destructive"
        onClick={onLeave}
        aria-label="Quitter la salle"
        title="Quitter la salle"
        className="h-10 w-10 rounded-full p-0 sm:h-11 sm:w-11"
      >
        <PhoneOff className="h-4 w-4" />
      </Button>
    </div>
  );
}

