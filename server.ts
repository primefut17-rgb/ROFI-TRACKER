import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncFromGoogleSheets } from './server/rofiSync.ts';
import {
  claimAdminPassword,
  getAdminStatus,
  getPublicClubOverrides,
  getPublicMatchOverrides,
  getPublicPlayerOverrides,
  getPublicSiteSettings,
  loginAdminPassword,
  sanitizeClubOverride,
  sanitizeMatchOverride,
  sanitizePlayerOverride,
  sanitizeSiteSettings,
  updateSiteSettings,
  upsertClubOverride,
  upsertMatchOverride,
  upsertPlayerOverride,
  verifyAdminBearer,
} from './server/adminStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USER_ID_RE = /^\d{1,20}$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 2000;

interface CachedAvatar {
  userId: string | null;
  imageUrl: string | null;
  expiresAt: number;
}

const avatarCache = new Map<string, CachedAvatar>();

function setCache(key: string, value: CachedAvatar): void {
  if (avatarCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = avatarCache.keys().next().value;
    if (oldestKey !== undefined) {
      avatarCache.delete(oldestKey);
    }
  }
  avatarCache.set(key, value);
}

function getSafeRbxcdnUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.endsWith('.rbxcdn.com')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function resolveUserIdByUsername(username: string): Promise<string | null> {
  const res = await fetch('https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usernames: [username], excludeBannedUsers: false }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;
  const payload = (await res.json()) as { data?: Array<{ id?: number | string }> };
  const firstId = payload.data?.[0]?.id;
  if (firstId === undefined || firstId === null) return null;
  const uid = String(firstId);
  return USER_ID_RE.test(uid) ? uid : null;
}

async function fetchHeadshotByUserId(userId: string): Promise<string | null> {
  const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${encodeURIComponent(
    userId
  )}&size=150x150&format=Png&isCircular=false`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return null;
  const payload = (await res.json()) as {
    data?: Array<{ state?: string; imageUrl?: string }>;
  };
  const item = payload.data?.[0];
  if (!item || item.state !== 'Completed') return null;
  return getSafeRbxcdnUrl(item.imageUrl);
}

const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'gif' | 'webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // GIF: GIF87a or GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'gif';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  }, express.static(UPLOADS_DIR, { fallthrough: true, dotfiles: 'ignore', maxAge: '7d' }));
  app.use('/api/rofi/admin', express.json({ limit: '6mb' }));

  app.get('/api/rofi/admin/status', (req: Request, res: Response) => {
    res.json(getAdminStatus(req.headers.authorization));
  });

  app.post('/api/rofi/admin/claim', (req: Request, res: Response) => {
    const password = (req.body as { password?: unknown } | undefined)?.password;
    const result = claimAdminPassword(password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ token: result.token, configured: true, authenticated: true });
  });

  app.post('/api/rofi/admin/login', (req: Request, res: Response) => {
    const password = (req.body as { password?: unknown } | undefined)?.password;
    const result = loginAdminPassword(password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ token: result.token, configured: true, authenticated: true });
  });

  app.get('/api/rofi/admin-data', (_req: Request, res: Response) => {
    res.json({
      playerOverrides: getPublicPlayerOverrides(),
      matchOverrides: getPublicMatchOverrides(),
      clubOverrides: getPublicClubOverrides(),
      siteSettings: getPublicSiteSettings(),
    });
  });

  app.post('/api/rofi/admin/upload-image', (req: Request, res: Response) => {
    if (!verifyAdminBearer(req.headers.authorization)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const rawDataUrl = (req.body as { dataUrl?: unknown } | undefined)?.dataUrl;
    if (typeof rawDataUrl !== 'string') {
      res.status(400).json({ error: 'Image data is required.' });
      return;
    }
    const match = /^data:image\/(?:png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(
      rawDataUrl.trim()
    );
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, WEBP, or GIF images are supported.' });
      return;
    }
    const buf = Buffer.from(match[1], 'base64');
    if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 3 MB.' });
      return;
    }
    const ext = detectImageExtension(buf);
    if (!ext) {
      res.status(400).json({ error: 'Invalid image file content.' });
      return;
    }
    const filename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    res.json({ url: `/uploads/${filename}` });
  });

  app.put('/api/rofi/admin/player/:playerId', (req: Request, res: Response) => {
    if (!verifyAdminBearer(req.headers.authorization)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const rawId = typeof req.params.playerId === 'string' ? req.params.playerId.trim() : '';
    if (!/^[a-z0-9_-]{1,64}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid player ID.' });
      return;
    }
    const sanitized = sanitizePlayerOverride(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid player edit payload.' });
      return;
    }
    const saved = upsertPlayerOverride(rawId, sanitized);
    res.json({ playerId: rawId, override: saved });
  });

  app.put('/api/rofi/admin/match/:matchId', (req: Request, res: Response) => {
    if (!verifyAdminBearer(req.headers.authorization)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const rawId = typeof req.params.matchId === 'string' ? req.params.matchId.trim() : '';
    if (!/^[a-z0-9_-]{1,96}$/i.test(rawId)) {
      res.status(400).json({ error: 'Invalid match ID.' });
      return;
    }
    const sanitized = sanitizeMatchOverride(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid match edit payload.' });
      return;
    }
    const saved = upsertMatchOverride(rawId, sanitized);
    res.json({ matchId: rawId, override: saved });
  });

  app.put('/api/rofi/admin/club/:clubId', (req: Request, res: Response) => {
    if (!verifyAdminBearer(req.headers.authorization)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const rawId = typeof req.params.clubId === 'string' ? req.params.clubId.trim().toLowerCase() : '';
    if (!/^[a-z0-9_-]{1,64}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid club ID.' });
      return;
    }
    const sanitized = sanitizeClubOverride(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid club edit payload.' });
      return;
    }
    const saved = upsertClubOverride(rawId, sanitized);
    res.json({ clubId: rawId, override: saved });
  });

  app.put('/api/rofi/admin/site', (req: Request, res: Response) => {
    if (!verifyAdminBearer(req.headers.authorization)) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    const sanitized = sanitizeSiteSettings(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid site settings payload.' });
      return;
    }
    const saved = updateSiteSettings(sanitized);
    res.json({ siteSettings: saved });
  });

  app.get('/api/roblox/avatar', async (req: Request, res: Response) => {
    const rawUserId = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    const rawUsername = typeof req.query.username === 'string' ? req.query.username.trim() : '';

    const validUserId = USER_ID_RE.test(rawUserId) ? rawUserId : null;
    const validUsername = USERNAME_RE.test(rawUsername) ? rawUsername : null;

    if (!validUserId && !validUsername) {
      res.status(400).json({ error: 'Provide a valid Roblox userId or username.' });
      return;
    }

    const cacheKey = validUserId
      ? `id:${validUserId}`
      : `user:${validUsername!.toLowerCase()}`;
    const cached = avatarCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ userId: cached.userId, imageUrl: cached.imageUrl });
      return;
    }

    try {
      let resolvedId = validUserId;
      if (!resolvedId && validUsername) {
        resolvedId = await resolveUserIdByUsername(validUsername);
      }

      const imageUrl = resolvedId ? await fetchHeadshotByUserId(resolvedId) : null;
      const entry: CachedAvatar = {
        userId: resolvedId,
        imageUrl,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      setCache(cacheKey, entry);
      if (resolvedId) setCache(`id:${resolvedId}`, entry);
      if (validUsername) setCache(`user:${validUsername.toLowerCase()}`, entry);

      res.json({ userId: resolvedId, imageUrl });
    } catch {
      res.status(502).json({ userId: validUserId, imageUrl: null });
    }
  });

  app.get('/api/rofi/state', async (req: Request, res: Response) => {
    const force = req.query.refresh === '1';
    try {
      const state = await syncFromGoogleSheets(force);
      res.json(state);
    } catch {
      res.status(502).json({ error: 'Unable to sync ROFI spreadsheet right now.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ROFITracker server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
