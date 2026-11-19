import type { LiveAuthenticationMiddleware, LiveHandlerDependencies } from '../../../types/liveProtocol.js';
import { parseCookies } from '../../../utils/parseCookies.js';

export function createLiveAuthenticationController(
  { store, tokenService }: LiveHandlerDependencies,
): LiveAuthenticationMiddleware {
  return async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies.teachme_session ?? (socket.handshake.auth?.token as string | undefined);
      const payload = tokenService.verify(token);
      if (!payload) {
        next(new Error('Authentification Socket.IO requise.'));
        return;
      }
      const db = await store.read();
      const user = db.users.find((candidate) => candidate.id === payload.userId);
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
  };
}
