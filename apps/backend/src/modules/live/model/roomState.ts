import type { RoomParticipant } from '../../../types/liveProtocol.js';

export class LiveRoomState {
  readonly rooms = new Map<string, Map<string, RoomParticipant>>();
  readonly grantedSpeakers = new Map<string, Set<string>>();
  readonly sessionEndsAt = new Map<string, number>();

  getRoomParticipants = (sessionId: string): RoomParticipant[] => {
    const room = this.rooms.get(sessionId);
    return room ? Array.from(room.values()) : [];
  };

  isActiveRoomParticipant = (sessionId: string, socketId: string): boolean =>
    Boolean(
      this.rooms.get(sessionId)?.has(socketId) &&
      this.sessionEndsAt.has(sessionId) &&
      Date.now() < (this.sessionEndsAt.get(sessionId) ?? 0),
    );
}
