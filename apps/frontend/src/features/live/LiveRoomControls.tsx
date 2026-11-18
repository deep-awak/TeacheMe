import { Mic, MicOff, MonitorUp, Shield, Video, VideoOff } from 'lucide-react';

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
      <button type="button" onClick={onToggleMic} disabled={previewMode} aria-label={micEnabled ? 'Couper le micro' : 'Activer le micro'} aria-pressed={micEnabled} className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition sm:px-4 ${micEnabled ? 'bg-white/10 hover:bg-white/20' : 'bg-[#C43914] hover:bg-[#A82E0E]'}`}>
        {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        <span className="hidden sm:inline">{micEnabled ? 'Micro actif' : 'Micro coupé'}</span>
      </button>
      <button type="button" onClick={onToggleCam} disabled={previewMode} aria-label={camEnabled ? 'Désactiver la caméra' : 'Activer la caméra'} aria-pressed={camEnabled} className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition sm:px-4 ${camEnabled ? 'bg-white/10 hover:bg-white/20' : 'bg-[#C43914] hover:bg-[#A82E0E]'}`}>
        {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        <span className="hidden sm:inline">{camEnabled ? 'Caméra active' : 'Caméra coupée'}</span>
      </button>
      {canShare ? (
        <button type="button" onClick={onToggleScreen} disabled={previewMode} className={`inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-xs font-medium text-white transition sm:px-4 ${sharingScreen ? 'bg-[#A82E0E]' : 'bg-[#C43914] hover:bg-[#A82E0E]'}`}>
          <MonitorUp className="h-4 w-4" />
          <span className="hidden sm:inline">{sharingScreen ? 'Arrêter le partage' : 'Partager l’écran'}</span>
          <span className="sm:hidden">Écran</span>
        </button>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2 text-[10px] text-white/55"><Shield className="h-3.5 w-3.5" />Partage réservé à l’animateur</span>
      )}
    </div>
  );
}
