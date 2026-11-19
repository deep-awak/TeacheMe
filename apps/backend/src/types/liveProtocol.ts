import type { DataStore } from '@/types/database.js';
import type { SessionTokenService } from '@/types/security.js';
import type { Server } from 'socket.io';

export type RoomParticipant = {
  socketId: string;
  userId: string;
  identifiant: string;
  nomComplet: string;
  isHost: boolean;
  canShareScreen: boolean;
  isSharingScreen: boolean;
};

export type LiveHandlerDependencies = {
  tokenService: SessionTokenService;
  store: DataStore;
};

export type LiveAuthenticationMiddleware = Parameters<Server['use']>[0];

export type LiveAcknowledgement = {
  ok: boolean;
  error?: string;
};

export type LiveJoinAcknowledgement = LiveAcknowledgement & {
  participants?: RoomParticipant[];
};

export type LiveAcknowledgementCallback<T extends LiveAcknowledgement = LiveAcknowledgement> =
  (response: T) => void;
