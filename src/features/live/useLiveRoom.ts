import { useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { LiveChatMessage, LiveParticipant } from '@/features/live/liveRoomTypes';
import { useLiveRoomConnection } from '@/features/live/useLiveRoomConnection';
import { useLiveRoomMedia } from '@/features/live/useLiveRoomMedia';

export type { LiveChatMessage, LiveParticipant } from '@/features/live/liveRoomTypes';

export function useLiveRoom(
  sessionId: string,
  onError: (message: string) => void,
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

  useLiveRoomConnection({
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
  });
  const mediaControls = useLiveRoomMedia({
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
  });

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
    ...mediaControls,
  };
}
