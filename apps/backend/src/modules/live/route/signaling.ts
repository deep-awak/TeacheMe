import type { Server, Socket } from 'socket.io';
import type { LiveHandlerDependencies } from '@/types/liveProtocol.js';
import { LiveRoomState } from '@/modules/live/model/roomState.js';
import { createLiveAuthenticationController } from '@/modules/live/controller/liveAuthenticationController.js';
import { registerSessionJoinHandler } from '@/modules/live/controller/roomJoinHandlers.js';
import { registerRoomControlHandlers } from '@/modules/live/controller/roomControlHandlers.js';
import { registerRoomChatHandlers } from '@/modules/live/controller/roomChatHandlers.js';

export function registerLiveHandlers(
  io: Server,
  deps: LiveHandlerDependencies,
): void {
  const { store } = deps;

  const state = new LiveRoomState();

  io.use(createLiveAuthenticationController(deps));

  io.on('connection', (socket: Socket) => {
    registerSessionJoinHandler(socket, store, state);
    registerRoomControlHandlers(io, socket, state);
    registerRoomChatHandlers(io, socket, state);
  });
}
