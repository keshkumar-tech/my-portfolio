import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './server/api.ts';
import { store } from './server/store.ts';

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(cors());
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve in-memory uploaded & seeded media (inline by default, attachment on ?download=1)
  const serveMedia = (req: express.Request, res: express.Response) => {
    const rawPath = String((req.params as Record<string, string>)[0] || '');
    const safePath = path.posix.normalize(rawPath).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^\/+/, '');
    const media = store.media.get(safePath);
    if (!media) {
      res.status(404).send('Not found');
      return;
    }
    const wantsDownload = req.query.download === '1' || req.query.download === 'true';
    const disposition = wantsDownload ? 'attachment' : 'inline';
    res.setHeader('Content-Type', media.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${disposition}; filename="${media.filename}"`);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.send(media.buffer);
  };

  app.get('/media/preview/*', serveMedia);
  app.get('/media/*', serveMedia);

  // REST API routes
  app.use('/api', createApiRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      configFile: path.resolve('frontend/vite.config.js'),
      root: path.resolve('frontend'),
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
