import cookieParser from 'cookie-parser';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { compose } from './server/compose.js';
import { registerLiveHandlers } from './server/live/signaling.js';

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
      origin: true,
      credentials: true,
    },
  });
  registerLiveHandlers(io, {
    tokenService: container.tokenService,
    store: container.store,
  });

  if (container.config.nodeEnv !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(container.config.port, '0.0.0.0', () => {
    process.stdout.write(`TeachMe server listening on http://0.0.0.0:${container.config.port}\n`);
  });
}

startServer().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Fatal startup error: ${msg}\n`);
  process.exit(1);
});
