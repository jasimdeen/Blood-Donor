import http from 'http';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './server/config/env.ts';
import { initializeDatabase } from './server/db/repository.ts';
import { verifyAdminToken } from './server/middleware/auth.ts';
import { sanitizeInputs } from './server/middleware/sanitize.ts';
import { createAdminRoutes } from './server/routes/adminRoutes.ts';
import { createPublicRoutes } from './server/routes/publicRoutes.ts';

async function startServer() {
  const dbStatus = await initializeDatabase();
  console.log(`[UyirBlood] Data layer initialized (${dbStatus.mode})`);

  const app = express();
  app.set('trust proxy', 1);

  const server = http.createServer(app);

  const allowedOrigins = new Set<string>([
    env.appUrl,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);

  const corsOptions: cors.CorsOptions = {
    origin(origin, callback) {
      // Allow same-origin requests (no Origin header) or configured origins
      if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  };

  const io = new SocketIOServer(server, {
    path: '/socket.io',
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Socket origin not allowed'));
      },
      credentials: true,
    },
  });

  // Authenticate admin sockets before joining the 'admins' broadcast room
  io.use((socket, next) => {
    const token =
      typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : '';
    if (!token) {
      next(new Error('Unauthorized socket connection'));
      return;
    }
    try {
      const admin = verifyAdminToken(token);
      socket.data.admin = admin;
      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('admins');
  });

  // Security headers (keep CSP & frameguard relaxed for AI Studio iframe preview & Google Maps embed)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(sanitizeInputs);

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded. Please try again shortly.' },
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: dbStatus.mode });
  });

  app.use('/api', createPublicRoutes(io));
  app.use('/api/admin', createAdminRoutes());

  // 404 for unknown API paths
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  if (env.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(env.port, '0.0.0.0', () => {
    console.log(`[UyirBlood] Server listening on http://0.0.0.0:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('[UyirBlood] Fatal server startup error:', err);
  process.exit(1);
});
