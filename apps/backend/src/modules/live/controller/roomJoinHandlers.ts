import type { Socket } from 'socket.io';
import type { DataStore } from '../../../types/database.js';
import type { LiveAcknowledgementCallback, LiveJoinAcknowledgement, RoomParticipant } from '../../../types/liveProtocol.js';
import { JoinRoomSchema } from '../../../validators/liveProtocol.js';
import { LiveRoomState } from '../model/roomState.js';

export function registerSessionJoinHandler(socket: Socket, store: DataStore, state: LiveRoomState): void {
  const userId = String(socket.data.userId);
  const identifiant = String(socket.data.identifiant);
  const nomComplet = String(socket.data.nomComplet);
  const role = String(socket.data.role);
  const { rooms, grantedSpeakers, sessionEndsAt, getRoomParticipants } = state;
    socket.on('session:join', async (rawPayload, ack?: LiveAcknowledgementCallback<LiveJoinAcknowledgement>) => {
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

}
