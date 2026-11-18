import type { Server, Socket } from 'socket.io';
import type { SessionTokenService } from '../security/sessionToken.js';
import type { DataStore } from '../store/jsonStore.js';
import { parseCookies } from './protocol.js';
import { LiveRoomState } from './roomState.js';
import { registerSessionJoinHandler } from './roomJoinHandlers.js';
import { registerRoomControlHandlers } from './roomControlHandlers.js';
import { registerRoomChatHandlers } from './roomChatHandlers.js';

export function registerLiveHandlers(
  io: Server,
  deps: { tokenService: SessionTokenService; store: DataStore },
): void {
  const { tokenService, store } = deps;

  const state = new LiveRoomState();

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
    registerSessionJoinHandler(socket, store, state);
    registerRoomControlHandlers(io, socket, state);
    registerRoomChatHandlers(io, socket, state);
  });
}
