import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Socket } from 'socket.io-client';

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

type PeerState = {
  sessionId: string;
  peersRef: MutableRefObject<Map<string, RTCPeerConnection>>;
  localStreamRef: MutableRefObject<MediaStream | null>;
  setRemoteStreams: Dispatch<SetStateAction<Record<string, MediaStream>>>;
};

export function closeLivePeer(
  remoteSocketId: string,
  peersRef: PeerState['peersRef'],
  setRemoteStreams: PeerState['setRemoteStreams'],
) {
  const peer = peersRef.current.get(remoteSocketId);
  if (peer) {
    peer.close();
    peersRef.current.delete(remoteSocketId);
  }
  setRemoteStreams((previous) => {
    const next = { ...previous };
    delete next[remoteSocketId];
    return next;
  });
}

export function createLivePeerConnection(
  remoteSocketId: string,
  initiator: boolean,
  socket: Socket,
  { sessionId, peersRef, localStreamRef, setRemoteStreams }: PeerState,
) {
  const existing = peersRef.current.get(remoteSocketId);
  if (existing) return existing;

  const peer = new RTCPeerConnection(ICE_CONFIG);
  peersRef.current.set(remoteSocketId, peer);
  const stream = localStreamRef.current;
  if (stream) {
    for (const track of stream.getTracks()) peer.addTrack(track, stream);
  }
  peer.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('webrtc:ice-candidate', { sessionId, targetSocketId: remoteSocketId, data: event.candidate });
    }
  };
  peer.ontrack = (event) => {
    const [remoteStream] = event.streams;
    if (remoteStream) setRemoteStreams((previous) => ({ ...previous, [remoteSocketId]: remoteStream }));
  };
  if (initiator) {
    void peer.createOffer().then(async (offer) => {
      await peer.setLocalDescription(offer);
      socket.emit('webrtc:offer', { sessionId, targetSocketId: remoteSocketId, data: offer });
    });
  }
  return peer;
}
