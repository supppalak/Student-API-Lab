import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import xss from 'xss-clean';
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientBuild = path.resolve(currentDirectory, '../dist');

export function createApp({ databaseReady } = {}) {
  const app = express();
  const allowList = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: allowList.length ? allowList : true,
      credentials: true,
    }),
  );
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }));
  app.use(express.json({ limit: '100kb' }));
  app.use(mongoSanitize());
  app.use(xss());

  if (databaseReady) app.use('/api', databaseReady);

  app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));
  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use(notFound);

  if (existsSync(clientBuild)) {
    app.use(express.static(clientBuild, { maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0 }));
    app.get('*', (_req, res) => res.sendFile(path.join(clientBuild, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
