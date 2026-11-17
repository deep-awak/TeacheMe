import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export type LiveParticipant = {
  socketId: string;
  userId: string;
  identifiant: string;
  nomComplet: string;
  isHost: boolean;
  canShareScreen: boolean;
  isSharingScreen: boolean;
};

export type LiveChatMessage = {
  id: string;
  authorNom: string;
  authorIdentifiant: string;
  message: string;
  sentAt: string;
};

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function useLiveRoom(
  sessionId: string,
  onError: (msg: string) => void,
  onSessionEnded: () => void,
  enabled = true,
) {
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState<LiveParticipant[]>([]);
  const [chatMessages, setChatMessages] = useState<LiveChatMessage[]>([]);
  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const closePeer = useCallback((remoteSocketId: string) => {
    const pc = peersRef.current.get(remoteSocketId);
    if (pc) {
      pc.close();
      peersRef.current.delete(remoteSocketId);
    }
    setRemoteStreams((prev) => {
      const next = { ...prev };
      delete next[remoteSocketId];
      return next;
    });
  }, []);

  const createPeerConnection = useCallback(
    (remoteSocketId: string, initiator: boolean, socket: Socket) => {
      const existing = peersRef.current.get(remoteSocketId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_CONFIG);
      peersRef.current.set(remoteSocketId, pc);

      const stream = localStreamRef.current;
      if (stream) {
        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc:ice-candidate', {
            sessionId,
            targetSocketId: remoteSocketId,
            data: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (remoteStream) {
          setRemoteStreams((prev) => ({ ...prev, [remoteSocketId]: remoteStream }));
        }
      };

      if (initiator) {
        void pc.createOffer().then(async (offer) => {
          await pc.setLocalDescription(offer);
          socket.emit('webrtc:offer', {
            sessionId,
            targetSocketId: remoteSocketId,
            data: offer,
          });
        });
      }

      return pc;
    },
    [sessionId],
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    const init = async () => {
      // Request local media gracefully (fallback cleanly if unavailable in browser)
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          if (active) {
            localStreamRef.current = media;
            setLocalStream(media);
            setMicEnabled(true);
            setCamEnabled(true);
          } else {
            media.getTracks().forEach((t) => t.stop());
          }
        } catch {
          // Audio-only or no-device fallback
          try {
            const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (active) {
              localStreamRef.current = audioOnly;
              setLocalStream(audioOnly);
              setMicEnabled(true);
            } else {
              audioOnly.getTracks().forEach((t) => t.stop());
            }
          } catch {
            // Continue in listener/chat mode
          }
        }
      }

      if (!active) return;

      const socket = io({
        path: '/socket.io',
        withCredentials: true,
      });
      socketRef.current = socket;

      socket.on('connect', () => {
        setConnected(true);
        socket.emit(
          'session:join',
          { sessionId },
          (res: { ok: boolean; error?: string; participants?: LiveParticipant[] }) => {
            if (!res.ok) {
              onError(res.error ?? 'Impossible de rejoindre la salle Live.');
              return;
            }
            const list = res.participants ?? [];
            setParticipants(list);
            // Initiate WebRTC offers to existing peers in the room
            for (const p of list) {
              if (p.socketId !== socket.id) {
                createPeerConnection(p.socketId, true, socket);
              }
            }
          },
        );
      });

      socket.on('connect_error', (err) => {
        setConnected(false);
        onError(err.message || 'Connexion temps réel interrompue.');
      });

      socket.on('disconnect', () => {
        setConnected(false);
        setParticipants([]);
      });

      socket.on('session:ended', onSessionEnded);

      socket.on('room:participant-joined', (payload: { participants: LiveParticipant[] }) => {
        setParticipants(payload.participants);
      });

      socket.on('room:participants-updated', (payload: { participants: LiveParticipant[] }) => {
        setParticipants(payload.participants);
      });

      socket.on(
        'room:participant-left',
        (payload: { socketId: string; participants: LiveParticipant[] }) => {
          closePeer(payload.socketId);
          setParticipants(payload.participants);
        },
      );

      socket.on('webrtc:offer', async (payload: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
        const pc = createPeerConnection(payload.fromSocketId, false, socket);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          sessionId,
          targetSocketId: payload.fromSocketId,
          data: answer,
        });
      });

      socket.on('webrtc:answer', async (payload: { fromSocketId: string; data: RTCSessionDescriptionInit }) => {
        const pc = peersRef.current.get(payload.fromSocketId);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
        }
      });

      socket.on('webrtc:ice-candidate', async (payload: { fromSocketId: string; data: RTCIceCandidateInit }) => {
        const pc = peersRef.current.get(payload.fromSocketId);
        if (pc && payload.data) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.data));
        }
      });

      socket.on('room:chat', (msg: LiveChatMessage) => {
        setChatMessages((prev) => [...prev, msg]);
      });
    };

    void init();

    return () => {
      active = false;
      socketRef.current?.emit('session:leave');
      socketRef.current?.disconnect();
      socketRef.current = null;
      for (const pc of peersRef.current.values()) {
        pc.close();
      }
      peersRef.current.clear();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [enabled, sessionId, createPeerConnection, closePeer, onError, onSessionEnded]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const audioTracks = stream.getAudioTracks();
    const next = !micEnabled;
    audioTracks.forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
  }, [micEnabled]);

  const toggleCam = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const videoTracks = stream.getVideoTracks();
    if (videoTracks.length === 0) return;
    const next = !camEnabled;
    videoTracks.forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  }, [camEnabled]);

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setSharingScreen(false);
    socketRef.current?.emit('screen:share-stop', { sessionId });
  }, [sessionId]);

  const startScreenShare = useCallback(async () => {
    const socket = socketRef.current;
    if (!socket) return;

    socket.emit('screen:share-start', { sessionId }, async (res: { ok: boolean; error?: string }) => {
      if (!res.ok) {
        onError(res.error ?? 'Partage d’écran refusé.');
        return;
      }
      try {
        const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = display;
        setSharingScreen(true);

        const screenTrack = display.getVideoTracks()[0];
        if (screenTrack) {
          for (const pc of peersRef.current.values()) {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
            if (sender) {
              await sender.replaceTrack(screenTrack);
            } else {
              pc.addTrack(screenTrack, display);
            }
          }
          screenTrack.onended = () => {
            stopScreenShare();
          };
        }
      } catch {
        socket.emit('screen:share-stop', { sessionId });
      }
    });
  }, [sessionId, onError, stopScreenShare]);

  const grantScreen = useCallback(
    (targetUserId: string) => {
      socketRef.current?.emit('screen:grant', { sessionId, targetUserId });
    },
    [sessionId],
  );

  const revokeScreen = useCallback(
    (targetUserId: string) => {
      socketRef.current?.emit('screen:revoke', { sessionId, targetUserId });
    },
    [sessionId],
  );

  const sendChat = useCallback(
    (message: string) => {
      socketRef.current?.emit('room:chat', { sessionId, message });
    },
    [sessionId],
  );

  return {
    connected,
    participants,
    chatMessages,
    micEnabled,
    camEnabled,
    sharingScreen,
    localStream,
    remoteStreams,
    mySocketId: socketRef.current?.id ?? '',
    toggleMic,
    toggleCam,
    startScreenShare,
    stopScreenShare,
    grantScreen,
    revokeScreen,
    sendChat,
  };
}
