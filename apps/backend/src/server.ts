import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server as SocketIOServer } from 'socket.io';
import { compose } from '@/compose.js';
import { errorController } from '@/controllers/errorController.js';
import { registerLiveHandlers } from '@/modules/live/route/signaling.js';

dotenv.config();

async function startServer() {
  const container = await compose(process.env);
  const app = express();
  app.set('trust proxy', 1);
  app.set('etag', 'weak');
  const server = http.createServer(app);
  server.requestTimeout = 30_000;
  server.headersTimeout = 35_000;
  server.keepAliveTimeout = 65_000;

  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use('/api', (req, res, next) => {
    if (req.method === 'GET') {
      res.vary('Cookie');
      const noStorePaths = [
        '/auth/me',
        '/profile/learning',
        '/community',
        '/sessions',
        '/assessments',
        '/library',
        '/bulletins',
        '/admin',
        '/events/proposals',
      ];
      const containsPersonalData = noStorePaths.some((path) =>
        req.path === path || req.path.startsWith(`${path}/`),
      );
      res.setHeader('Cache-Control', containsPersonalData ? 'no-store' : 'private, no-cache');
    }
    next();
  });

  // Mount API routes
  app.use('/api', container.apiRouter);
  app.use('/api', errorController);
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true, service: 'teachme' });
  });
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${container.config.appUrl}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', (_req, res) => {
    const baseUrl = container.config.appUrl.replace(/\/+$/, '');
    const paths = ['/', '/cours', '/evenements', '/conditions', '/regles'];
    const urls = paths
      .map((path) => `  <url><loc>${baseUrl}${path === '/' ? '' : path}</loc></url>`)
      .join('\n');
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );
  });

  const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
  const indexPath = path.join(frontendDist, 'index.html');
  const shouldServeFrontend =
    container.config.nodeEnv === 'production' ||
    (process.env.SERVE_FRONTEND !== 'false' && fs.existsSync(indexPath));

  if (shouldServeFrontend) {
    if (!fs.existsSync(indexPath)) {
      throw new Error(`Build frontend introuvable : ${indexPath}`);
    }
    app.use(express.static(frontendDist, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return;
        }
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache');
          return;
        }
        res.setHeader('Cache-Control', 'public, max-age=3600');
      },
    }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io/')) {
        next();
        return;
      }
      res.sendFile(indexPath);
    });
  }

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

  let lifecycleRunning = false;
  const processScheduledSessions = async () => {
    if (lifecycleRunning) return;
    lifecycleRunning = true;
    try {
      const endedSessionIds = await container.service.processScheduledSessions();
      for (const sessionId of endedSessionIds) {
        io.to(sessionId).emit('session:ended');
        io.in(sessionId).disconnectSockets(true);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      process.stderr.write(`Session scheduling error: ${message}\n`);
    } finally {
      lifecycleRunning = false;
    }
  };
  void processScheduledSessions();
  const sessionLifecycleTimer = setInterval(() => void processScheduledSessions(), 5_000);
  sessionLifecycleTimer.unref();

  let shuttingDown = false;
  const gracefulShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    process.stdout.write(`Shutting down TeachMe API (${signal})...\n`);
    clearInterval(sessionLifecycleTimer);
    const forceExit = setTimeout(() => process.exit(1), 10_000);
    forceExit.unref();

    io.close(() => {
      server.close(async () => {
        try {
          await container.store.close();
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          process.stderr.write(`Store close error: ${message}\n`);
        } finally {
          clearTimeout(forceExit);
          process.exit(0);
        }
      });
    });
  };

  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.once('SIGINT', () => gracefulShutdown('SIGINT'));

  server.listen(container.config.port, '0.0.0.0', () => {
    process.stdout.write(`TeachMe API listening on http://0.0.0.0:${container.config.port}\n`);
  });
}

startServer().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Fatal startup error: ${msg}\n`);
  process.exit(1);
});
