import type { Server, Socket } from 'socket.io';
import type { LiveAcknowledgementCallback } from '../../../types/liveProtocol.js';
import { JoinRoomSchema, ScreenGrantSchema, SignalPayloadSchema } from '../../../validators/liveProtocol.js';
import { LiveRoomState } from '../model/roomState.js';

export function registerRoomControlHandlers(io: Server, socket: Socket, state: LiveRoomState): void {
  const { rooms, grantedSpeakers, getRoomParticipants, isActiveRoomParticipant } = state;
    socket.on('webrtc:offer', (raw) => {
      const parsed = SignalPayloadSchema.safeParse(raw);
      if (!parsed.success) return;
      const room = rooms.get(parsed.data.sessionId);
      if (
        !isActiveRoomParticipant(parsed.data.sessionId, socket.id) ||
        !room?.has(parsed.data.targetSocketId)
      ) return;
      io.to(parsed.data.targetSocketId).emit('webrtc:offer', {
        fromSocketId: socket.id,
        data: parsed.data.data,
      });
    });

    socket.on('webrtc:answer', (raw) => {
      const parsed = SignalPayloadSchema.safeParse(raw);
      if (!parsed.success) return;
      const room = rooms.get(parsed.data.sessionId);
      if (
        !isActiveRoomParticipant(parsed.data.sessionId, socket.id) ||
        !room?.has(parsed.data.targetSocketId)
      ) return;
      io.to(parsed.data.targetSocketId).emit('webrtc:answer', {
        fromSocketId: socket.id,
        data: parsed.data.data,
      });
    });

    socket.on('webrtc:ice-candidate', (raw) => {
      const parsed = SignalPayloadSchema.safeParse(raw);
      if (!parsed.success) return;
      const room = rooms.get(parsed.data.sessionId);
      if (
        !isActiveRoomParticipant(parsed.data.sessionId, socket.id) ||
        !room?.has(parsed.data.targetSocketId)
      ) return;
      io.to(parsed.data.targetSocketId).emit('webrtc:ice-candidate', {
        fromSocketId: socket.id,
        data: parsed.data.data,
      });
    });

    socket.on('screen:share-start', (raw, ack?: LiveAcknowledgementCallback) => {
      const parsed = JoinRoomSchema.safeParse(raw);
      if (!parsed.success) return;
      if (!isActiveRoomParticipant(parsed.data.sessionId, socket.id)) {
        ack?.({ ok: false, error: 'La session n’est pas en cours.' });
        return;
      }
      const room = rooms.get(parsed.data.sessionId);
      const participant = room?.get(socket.id);
      if (!participant) {
        ack?.({ ok: false, error: 'Non connecté à la salle.' });
        return;
      }
      if (!participant.canShareScreen) {
        ack?.({ ok: false, error: 'Seul l’animateur (ou un participant autorisé) peut partager son écran.' });
        return;
      }
      participant.isSharingScreen = true;
      io.to(parsed.data.sessionId).emit('room:participants-updated', {
        participants: getRoomParticipants(parsed.data.sessionId),
      });
      ack?.({ ok: true });
    });

    socket.on('screen:share-stop', (raw) => {
      const parsed = JoinRoomSchema.safeParse(raw);
      if (!parsed.success) return;
      if (!isActiveRoomParticipant(parsed.data.sessionId, socket.id)) return;
      const room = rooms.get(parsed.data.sessionId);
      const participant = room?.get(socket.id);
      if (!participant) return;
      participant.isSharingScreen = false;
      io.to(parsed.data.sessionId).emit('room:participants-updated', {
        participants: getRoomParticipants(parsed.data.sessionId),
      });
    });

    socket.on('screen:grant', (raw) => {
      const parsed = ScreenGrantSchema.safeParse(raw);
      if (!parsed.success) return;
      const { sessionId, targetUserId } = parsed.data;
      if (!isActiveRoomParticipant(sessionId, socket.id)) return;
      const room = rooms.get(sessionId);
      const actor = room?.get(socket.id);
      if (!actor?.isHost) return;

      let set = grantedSpeakers.get(sessionId);
      if (!set) {
        set = new Set<string>();
        grantedSpeakers.set(sessionId, set);
      }
      set.add(targetUserId);

      if (room) {
        for (const p of room.values()) {
          if (p.userId === targetUserId) {
            p.canShareScreen = true;
          }
        }
        io.to(sessionId).emit('room:participants-updated', {
          participants: getRoomParticipants(sessionId),
        });
      }
    });

    socket.on('screen:revoke', (raw) => {
      const parsed = ScreenGrantSchema.safeParse(raw);
      if (!parsed.success) return;
      const { sessionId, targetUserId } = parsed.data;
      if (!isActiveRoomParticipant(sessionId, socket.id)) return;
      const room = rooms.get(sessionId);
      const actor = room?.get(socket.id);
      if (!actor?.isHost) return;

      grantedSpeakers.get(sessionId)?.delete(targetUserId);
      if (room) {
        for (const p of room.values()) {
          if (p.userId === targetUserId && !p.isHost) {
            p.canShareScreen = false;
            p.isSharingScreen = false;
          }
        }
        io.to(sessionId).emit('room:participants-updated', {
          participants: getRoomParticipants(sessionId),
        });
      }
    });

}
