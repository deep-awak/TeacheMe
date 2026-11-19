import type { Server, Socket } from 'socket.io';
import { RoomChatSchema } from '@/validators/liveProtocol.js';
import { LiveRoomState } from '@/modules/live/model/roomState.js';

export function registerRoomChatHandlers(io: Server, socket: Socket, state: LiveRoomState): void {
  const identifiant = String(socket.data.identifiant);
  const nomComplet = String(socket.data.nomComplet);
  const { rooms, sessionEndsAt, grantedSpeakers, getRoomParticipants, isActiveRoomParticipant } = state;
    socket.on('room:chat', (raw) => {
      const parsed = RoomChatSchema.safeParse(raw);
      if (!parsed.success) return;
      if (!isActiveRoomParticipant(parsed.data.sessionId, socket.id)) return;
      io.to(parsed.data.sessionId).emit('room:chat', {
        id: `${Date.now()}-${socket.id.slice(0, 4)}`,
        authorNom: nomComplet,
        authorIdentifiant: identifiant,
        message: parsed.data.message,
        sentAt: new Date().toISOString(),
      });
    });

    const leaveAllRooms = () => {
      for (const [sessionId, room] of rooms.entries()) {
        if (room.has(socket.id)) {
          room.delete(socket.id);
          socket.to(sessionId).emit('room:participant-left', {
            socketId: socket.id,
            participants: getRoomParticipants(sessionId),
          });
          if (room.size === 0) {
            rooms.delete(sessionId);
            sessionEndsAt.delete(sessionId);
            grantedSpeakers.delete(sessionId);
          }
        }
      }
    };

    socket.on('session:leave', leaveAllRooms);
    socket.on('disconnect', leaveAllRooms);
}
