import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import type { SessionTokenService } from '../security/sessionToken.js';
import type { DataStore } from '../store/jsonStore.js';

const JoinRoomSchema = z.object({
  sessionId: z.string().min(1),
});

const SignalPayloadSchema = z.object({
  sessionId: z.string().min(1),
  targetSocketId: z.string().min(1),
  data: z.unknown(),
});

const ScreenGrantSchema = z.object({
  sessionId: z.string().min(1),
  targetUserId: z.string().min(1),
});

const RoomChatSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().trim().min(1).max(400),
});

export type RoomParticipant = {
  socketId: string;
  userId: string;
  identifiant: string;
  nomComplet: string;
  isHost: boolean;
  canShareScreen: boolean;
  isSharingScreen: boolean;
};

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

export function registerLiveHandlers(
  io: Server,
  deps: { tokenService: SessionTokenService; store: DataStore },
): void {
  const { tokenService, store } = deps;

  // Room-local state encapsulated inside the registration closure (no module-level mutable state)
  const rooms = new Map<string, Map<string, RoomParticipant>>();
  const grantedSpeakers = new Map<string, Set<string>>();
  const sessionEndsAt = new Map<string, number>();

  const getRoomParticipants = (sessionId: string): RoomParticipant[] => {
    const room = rooms.get(sessionId);
    return room ? Array.from(room.values()) : [];
  };

  const isActiveRoomParticipant = (sessionId: string, socketId: string): boolean =>
    Boolean(
      rooms.get(sessionId)?.has(socketId) &&
      sessionEndsAt.has(sessionId) &&
      Date.now() < (sessionEndsAt.get(sessionId) ?? 0),
    );

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies.teachme_session ?? (socket.handshake.auth?.token as string | undefined);
      const payload = tokenService.verify(token);
      if (!payload) {
        next(new Error('Authentification Socket.IO requise.'));
        return;
      }
      const db = await store.read();
      const user = db.users.find((u) => u.id === payload.userId);
      if (!user || user.statut !== 'VALIDE') {
        next(new Error('Compte non validé pour la salle Live.'));
        return;
      }
      socket.data.userId = user.id;
      socket.data.identifiant = user.identifiant;
      socket.data.nomComplet = user.nomComplet;
      socket.data.role = user.role;
      next();
    } catch {
      next(new Error('Erreur d’authentification temps réel.'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = String(socket.data.userId);
    const identifiant = String(socket.data.identifiant);
    const nomComplet = String(socket.data.nomComplet);
    const role = String(socket.data.role);

    socket.on('session:join', async (rawPayload, ack?: (res: { ok: boolean; error?: string; participants?: RoomParticipant[] }) => void) => {
      const parsed = JoinRoomSchema.safeParse(rawPayload);
      if (!parsed.success) {
        ack?.({ ok: false, error: 'Identifiant de session invalide.' });
        return;
      }
      const { sessionId } = parsed.data;
      const db = await store.read();
      const ses = db.sessions.find((s) => s.id === sessionId);
      if (!ses) {
        ack?.({ ok: false, error: 'Session introuvable.' });
        return;
      }

      const isHost = ses.animateurId === userId;
      const isAdmin = role === 'SUPERADMIN';
      const startsAt = Date.parse(ses.dateHeure);
      const endsAt = ses.dateFin
        ? Date.parse(ses.dateFin)
        : startsAt + ses.dureeMinutes * 60_000;
      const now = Date.now();
      if (ses.statut === 'ANNULEE' || ses.statut === 'TERMINEE') {
        ack?.({ ok: false, error: 'Cette session est terminée ou a été annulée.' });
        return;
      }
      if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || now < startsAt || now >= endsAt) {
        ack?.({ ok: false, error: 'La salle Live est accessible uniquement pendant l’horaire prévu.' });
        return;
      }
      const targetClassIds = ses.classeIds?.length ? ses.classeIds : [ses.classeId];
      const user = db.users.find((candidate) => candidate.id === userId);
      const isAllowed =
        isHost ||
        isAdmin ||
        (ses.selectionnesIds.includes(userId) &&
          Boolean(user?.classeId && targetClassIds.includes(user.classeId)));

      if (!isAllowed) {
        ack?.({ ok: false, error: 'Vous n’êtes pas inscrit ou sélectionné pour cette session.' });
        return;
      }

      let room = rooms.get(sessionId);
      if (!room) {
        room = new Map<string, RoomParticipant>();
        rooms.set(sessionId, room);
      }

      if (room.size >= 10 && !room.has(socket.id)) {
        ack?.({ ok: false, error: 'La salle WebRTC a atteint le maximum de 10 participants.' });
        return;
      }

      const grantedSet = grantedSpeakers.get(sessionId);
      const canShareScreen = isHost || Boolean(grantedSet?.has(userId));

      const participant: RoomParticipant = {
        socketId: socket.id,
        userId,
        identifiant,
        nomComplet,
        isHost,
        canShareScreen,
        isSharingScreen: false,
      };

      room.set(socket.id, participant);
      sessionEndsAt.set(sessionId, endsAt);
      await socket.join(sessionId);

      const participants = getRoomParticipants(sessionId);
      ack?.({ ok: true, participants });
      socket.to(sessionId).emit('room:participant-joined', { participant, participants });
    });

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

    socket.on('screen:share-start', (raw, ack?: (res: { ok: boolean; error?: string }) => void) => {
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
  });
}
