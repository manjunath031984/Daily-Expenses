import express from 'express';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './src/server/routes/apiRouter.js';
import { errorHandler } from './src/server/middleware/error.js';
import { rateLimiter } from './src/server/middleware/auth.js';
import { SchedulerService } from './src/server/services/schedulerService.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Security headers & Middleware
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Global Rate Limiter
  app.use('/api', rateLimiter(300, 15 * 60 * 1000));

  // Health check endpoints for Cloud Run & Kubernetes probes (#28 Observability)
  app.get(['/actuator/health', '/api/health'], (_req, res) => {
    res.json({
      status: 'UP',
      app: 'Daily Expenses',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
      database: 'OPERATIONAL'
    });
  });

  // API Routes
  app.use('/api', apiRouter);

  // Catch non-existent API routes with a clean JSON 404
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Error Handler
  app.use(errorHandler);

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);

    // Serve index.html for SPA routes in dev mode
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start background Daily Summary Scheduler (#26)
  SchedulerService.startScheduler();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Daily Expenses] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('[Daily Expenses] Fatal server boot failure:', err);
  process.exit(1);
});
