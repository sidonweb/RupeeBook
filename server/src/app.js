import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import config from './config.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// Same headers nginx sends in docker compose (client/nginx.conf).
function securityHeaders(req, res, next) {
  res.set({
    'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
  });
  next();
}

// Serves the built client from this server (single-container deploys such as
// Railway): hashed /assets are cached for a year, index.html never, and every
// non-API GET falls back to index.html so client-side routes like /voice load.
function serveClient(app, distPath) {
  const indexFile = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexFile)) {
    console.warn(`CLIENT_DIST_PATH set but ${indexFile} not found; serving the API only`);
    return;
  }

  app.use(
    express.static(distPath, {
      index: false,
      setHeaders(res, filePath) {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.set('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexFile);
  });
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '100kb' }));

  // Express 5 forwards thrown errors and rejected promises to errorHandler,
  // so handlers don't need try/catch wrappers.
  app.use('/api', apiRoutes);
  if (config.clientDistPath) serveClient(app, config.clientDistPath);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
