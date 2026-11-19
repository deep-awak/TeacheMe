import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { LiveChatMessage, LiveParticipant } from '@/features/live/liveRoomTypes';
import { closeLivePeer, createLivePeerConnection } from '@/features/live/liveRoomPeers';

type ConnectionOptions = {
  sessionId: string;
  enabled: boolean;
  onError: (message: string) => void;
  onSessionEnded: () => void;
  socketRef: MutableRefObject<Socket | null>;
  peersRef: MutableRefObject<Map<string, RTCPeerConnection>>;
  localStreamRef: MutableRefObject<MediaStream | null>;
  screenStreamRef: MutableRefObject<MediaStream | null>;
  setConnected: Dispatch<SetStateAction<boolean>>;
  setParticipants: Dispatch<SetStateAction<LiveParticipant[]>>;
  setChatMessages: Dispatch<SetStateAction<LiveChatMessage[]>>;
  setLocalStream: Dispatch<SetStateAction<MediaStream | null>>;
  setMicEnabled: Dispatch<SetStateAction<boolean>>;
  setCamEnabled: Dispatch<SetStateAction<boolean>>;
  setRemoteStreams: Dispatch<SetStateAction<Record<string, MediaStream>>>;
};

export function useLiveRoomConnection({
  sessionId,
  enabled,
  onError,
  onSessionEnded,
  socketRef,
  peersRef,
  localStreamRef,
  screenStreamRef,
  setConnected,
  setParticipants,
  setChatMessages,
  setLocalStream,
  setMicEnabled,
  setCamEnabled,
  setRemoteStreams,
}: ConnectionOptions) {
  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const init = async () => {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          if (active) {
            localStreamRef.current = media;
            setLocalStream(media);
            setMicEnabled(true);
            setCamEnabled(true);
          } else {
            media.getTracks().forEach((track) => track.stop());
          }
        } catch {
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (active) {
              localStreamRef.current = audioOnly;
              setLocalStream(audioOnly);
              setMicEnabled(true);
            } else {
              audioOnly.getTracks().forEach((track) => track.stop());
            }
          } catch {
            // Continue in listener/chat mode.
          }
        }
      }

      if (!active) return;
      const socket = io({ path: '/socket.io', withCredentials: true });
      socketRef.current = socket;
      socket.on('connect', () => {
        setConnected(true);
        socket.emit('session:join', { sessionId }, (result: { ok: boolean; error?: string; participants?: LiveParticipant[] }) => {
          if (!result.ok) {
            onError(result.error ?? 'Impossible de rejoindre la salle Live.');
            return;
          }
          const list = result.participants ?? [];
          setParticipants(list);
          for (const participant of list) {
            if (participant.socketId !== socket.id) {
              createLivePeerConnection(participant.socketId, true, socket, {
                sessionId, peersRef, localStreamRef, setRemoteStreams,
              });
            }
          }
        });
      });
      socket.on('connect_error', (error) => {
        setConnected(false);
        onError(error.message || 'Connexion temps réel interrompue.');
      });
      socket.on('disconnect', () => {
        setConnected(false);
        setParticipants([]);
      });
      socket.on('session:ended', onSessionEnded);
      socket.on('room:participant-joined', (payload: { participants: LiveParticipant[] }) => setParticipants(payload.participants));
      socket.on('room:participants-updated', (payload: { participants: LiveParticipant[] }) => setParticipants(payload.participants));
      socket.on('room:participant-left', (payload: { socketId: string; participants: LiveParticipant[] }) => {
        closeLivePeer(payload.socketId, peersRef, setRemoteStreams);
        setParticipants(payload.participants);
      });
      socket.on('webrtc:offer', async (payload: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
        const peer = createLivePeerConnection(payload.fromSocketId, false, socket, {
          sessionId, peersRef, localStreamRef, setRemoteStreams,
        });
        await peer.setRemoteDescription(new RTCSessionDescription(payload.data));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('webrtc:answer', { sessionId, targetSocketId: payload.fromSocketId, data: answer });
      });
      socket.on('webrtc:answer', async (payload: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
        const peer = peersRef.current.get(payload.fromSocketId);
        if (peer) await peer.setRemoteDescription(new RTCSessionDescription(payload.data));
      });
      socket.on('webrtc:ice-candidate', async (payload: { fromSocketId: string; data: RTCIceCandidateInit }) => {
        const peer = peersRef.current.get(payload.fromSocketId);
        if (peer && payload.data) await peer.addIceCandidate(new RTCIceCandidate(payload.data));
      });
      socket.on('room:chat', (message: LiveChatMessage) => {
        setChatMessages((previous) => [...previous, message]);
      });
    };

    void init();
    return () => {
      active = false;
      socketRef.current?.emit('session:leave');
      socketRef.current?.disconnect();
      socketRef.current = null;
      for (const peer of peersRef.current.values()) peer.close();
      peersRef.current.clear();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [
    enabled, sessionId, onError, onSessionEnded, socketRef, peersRef,
    localStreamRef, screenStreamRef, setConnected, setParticipants,
    setChatMessages, setLocalStream, setMicEnabled, setCamEnabled, setRemoteStreams,
  ]);
}
