import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { compose } from './server/compose.js';
import { registerLiveHandlers } from './server/live/signaling.js';

dotenv.config();

async function startServer() {
  const container = await compose(process.env);
  const app = express();
  app.set('trust proxy', 1);
  const server = http.createServer(app);

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  // Mount API routes
  app.use('/api', container.apiRouter);

  // Attach real-time Socket.IO WebRTC signaling on port 3000
  const io = new SocketIOServer(server, {
    path: '/socket.io',
    cors: {
      origin: container.config.nodeEnv === 'production' ? new URL(container.config.appUrl).origin : true,
      credentials: true,
    },
  });
  registerLiveHandlers(io, {
    tokenService: container.tokenService,
    store: container.store,
  });

  const processScheduledSessions = async () => {
    try {
      const endedSessionIds = await container.service.processScheduledSessions();
      for (const sessionId of endedSessionIds) {
        io.to(sessionId).emit('session:ended');
        io.in(sessionId).disconnectSockets(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      process.stderr.write(`Session scheduling error: ${message}\n`);
    }
  };
  void processScheduledSessions();
  const sessionLifecycleTimer = setInterval(() => void processScheduledSessions(), 5_000);
  sessionLifecycleTimer.unref();

  server.listen(container.config.port, '0.0.0.0', () => {
    process.stdout.write(`TeachMe API listening on http://0.0.0.0:${container.config.port}\n`);
  });
}

startServer().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Fatal startup error: ${msg}\n`);
  process.exit(1);
});
