import express from 'express';
import fs from 'fs';
import path from 'path';

const rootDir = import.meta.dirname || process.cwd();
const isProd = process.env.NODE_ENV === 'production';
const PORT = isProd ? Number(process.env.PORT) || 3000 : 3000;
const DATA_DIR = path.resolve(rootDir, '.jd-sync-data');
const SYNC_ID_REGEX = /^[A-Z0-9-]{4,32}$/;

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getWorkspaceFilePath(syncId: string): string | null {
  const normalized = syncId.trim().toUpperCase();
  if (!SYNC_ID_REGEX.test(normalized)) {
    return null;
  }
  return path.join(DATA_DIR, `${normalized}.json`);
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'jd-tasks-planner' });
  });

  app.get('/api/workspaces/:syncId', (req, res) => {
    const filePath = getWorkspaceFilePath(req.params.syncId);
    if (!filePath) {
      res.status(400).json({ error: 'Código de sincronización inválido.' });
      return;
    }

    if (!fs.existsSync(filePath)) {
      if (req.query.optional === '1') {
        res.json({ found: false });
        return;
      }
      res.status(404).json({ error: 'Espacio de trabajo no encontrado.' });
      return;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (req.query.optional === '1') {
        res.json({ found: true, snapshot: parsed });
        return;
      }
      res.json(parsed);
    } catch {
      res.status(500).json({ error: 'No se pudo leer el espacio de trabajo.' });
    }
  });

  app.put('/api/workspaces/:syncId', (req, res) => {
    const filePath = getWorkspaceFilePath(req.params.syncId);
    if (!filePath) {
      res.status(400).json({ error: 'Código de sincronización inválido.' });
      return;
    }

    const payload = req.body;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.tasks) || !Array.isArray(payload.goals)) {
      res.status(400).json({ error: 'Estructura de datos inválida.' });
      return;
    }

    try {
      const incomingUpdatedAt = typeof payload.updatedAt === 'number' ? payload.updatedAt : Date.now();
      if (fs.existsSync(filePath) && !req.query.force) {
        try {
          const existingRaw = fs.readFileSync(filePath, 'utf-8');
          const existing = JSON.parse(existingRaw);
          if (typeof existing.updatedAt === 'number' && existing.updatedAt > incomingUpdatedAt) {
            res.status(409).json({
              error: 'Existe una versión más reciente en otro dispositivo.',
              serverSnapshot: existing,
            });
            return;
          }
        } catch {
          // Proceed with overwrite if existing file is corrupted
        }
      }

      const toStore = {
        ...payload,
        syncId: req.params.syncId.trim().toUpperCase(),
        updatedAt: incomingUpdatedAt,
      };

      const tmpPath = `${filePath}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(toStore, null, 2), 'utf-8');
      fs.renameSync(tmpPath, filePath);

      res.json({ ok: true, updatedAt: toStore.updatedAt });
    } catch {
      res.status(500).json({ error: 'Error al guardar la sincronización.' });
    }
  });

  const distDir = path.resolve(rootDir, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (isProd && fs.existsSync(distIndex)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JD Tasks Planner server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
