import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { Socket } from 'socket.io-client';

type MediaOptions = {
  sessionId: string;
  onError: (message: string) => void;
  socketRef: MutableRefObject<Socket | null>;
  peersRef: MutableRefObject<Map<string, RTCPeerConnection>>;
  localStreamRef: MutableRefObject<MediaStream | null>;
  screenStreamRef: MutableRefObject<MediaStream | null>;
  micEnabled: boolean;
  camEnabled: boolean;
  setMicEnabled: Dispatch<SetStateAction<boolean>>;
  setCamEnabled: Dispatch<SetStateAction<boolean>>;
  setSharingScreen: Dispatch<SetStateAction<boolean>>;
};

export function useLiveRoomMedia({
  sessionId,
  onError,
  socketRef,
  peersRef,
  localStreamRef,
  screenStreamRef,
  micEnabled,
  camEnabled,
  setMicEnabled,
  setCamEnabled,
  setSharingScreen,
}: MediaOptions) {
  const toggleMic = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks();
    if (!tracks?.length) return;
    const next = !micEnabled;
    tracks.forEach((track) => { track.enabled = next; });
    setMicEnabled(next);
  }, [localStreamRef, micEnabled, setMicEnabled]);

  const toggleCam = useCallback(() => {
    const tracks = localStreamRef.current?.getVideoTracks();
    if (!tracks?.length) return;
    const next = !camEnabled;
    tracks.forEach((track) => { track.enabled = next; });
    setCamEnabled(next);
  }, [localStreamRef, camEnabled, setCamEnabled]);

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;
    setSharingScreen(false);
    socketRef.current?.emit('screen:share-stop', { sessionId });
  }, [screenStreamRef, sessionId, setSharingScreen, socketRef]);

  const startScreenShare = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit('screen:share-start', { sessionId }, async (result: { ok: boolean; error?: string }) => {
      if (!result.ok) {
        onError(result.error ?? 'Partage d’écran refusé.');
        return;
      }
      try {
        const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = display;
        setSharingScreen(true);
        const track = display.getVideoTracks()[0];
        if (track) {
          for (const peer of peersRef.current.values()) {
            const sender = peer.getSenders().find((item) => item.track?.kind === 'video');
            if (sender) await sender.replaceTrack(track);
            else peer.addTrack(track, display);
          }
          track.onended = stopScreenShare;
        }
      } catch {
        socket.emit('screen:share-stop', { sessionId });
      }
    });
  }, [onError, peersRef, screenStreamRef, sessionId, setSharingScreen, socketRef, stopScreenShare]);

  const grantScreen = useCallback((targetUserId: string) => {
    socketRef.current?.emit('screen:grant', { sessionId, targetUserId });
  }, [sessionId, socketRef]);
  const revokeScreen = useCallback((targetUserId: string) => {
    socketRef.current?.emit('screen:revoke', { sessionId, targetUserId });
  }, [sessionId, socketRef]);
  const sendChat = useCallback((message: string) => {
    socketRef.current?.emit('room:chat', { sessionId, message });
  }, [sessionId, socketRef]);

  return { toggleMic, toggleCam, startScreenShare, stopScreenShare, grantScreen, revokeScreen, sendChat };
}
