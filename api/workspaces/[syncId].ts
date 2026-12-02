import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';

interface VercelRequest extends IncomingMessage {
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const DATA_DIR = '/tmp/.jd-sync-data';
const SYNC_ID_REGEX = /^[A-Z0-9-]{4,32}$/;

function getWorkspaceFilePath(rawId: string): string | null {
  const normalized = rawId.trim().toUpperCase();
  if (!SYNC_ID_REGEX.test(normalized)) return null;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  return path.join(DATA_DIR, `${normalized}.json`);
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const rawSyncId = Array.isArray(req.query.syncId) ? req.query.syncId[0] : req.query.syncId;
  if (!rawSyncId) {
    res.status(400).json({ error: 'Código de sincronización requerido.' });
    return;
  }

  const filePath = getWorkspaceFilePath(rawSyncId);
  if (!filePath) {
    res.status(400).json({ error: 'Código de sincronización inválido.' });
    return;
  }

  if (req.method === 'GET') {
    const isOptional = req.query.optional === '1';
    if (!fs.existsSync(filePath)) {
      if (isOptional) {
        res.status(200).json({ found: false });
        return;
      }
      res.status(404).json({ error: 'Espacio de trabajo no encontrado.' });
      return;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (isOptional) {
        res.status(200).json({ found: true, snapshot: parsed });
        return;
      }
      res.status(200).json(parsed);
    } catch {
      res.status(500).json({ error: 'No se pudo leer el espacio de trabajo.' });
    }
    return;
  }

  if (req.method === 'PUT') {
    const payload = req.body as Record<string, unknown> | undefined;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.tasks) || !Array.isArray(payload.goals)) {
      res.status(400).json({ error: 'Estructura de datos inválida.' });
      return;
    }

    try {
      const incomingUpdatedAt = typeof payload.updatedAt === 'number' ? payload.updatedAt : Date.now();
      const force = req.query.force === '1';

      if (fs.existsSync(filePath) && !force) {
        try {
          const existing = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as { updatedAt?: number };
          if (typeof existing.updatedAt === 'number' && existing.updatedAt > incomingUpdatedAt) {
            res.status(409).json({
              error: 'Existe una versión más reciente en otro dispositivo.',
              serverSnapshot: existing,
            });
            return;
          }
        } catch {
          // Ignore corrupted existing file
        }
      }

      const toStore = {
        ...payload,
        syncId: rawSyncId.trim().toUpperCase(),
        updatedAt: incomingUpdatedAt,
      };
      fs.writeFileSync(filePath, JSON.stringify(toStore, null, 2), 'utf-8');
      res.status(200).json({ ok: true, updatedAt: toStore.updatedAt });
    } catch {
      res.status(500).json({ error: 'Error al guardar la sincronización.' });
    }
    return;
  }

  res.status(405).json({ error: 'Método no permitido.' });
}
