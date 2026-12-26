import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  AdminClubOverride,
  AdminMatchOverride,
  AdminPlayerOverride,
  AdminSiteSettings,
  AttributeKey,
  CardTheme,
  Club,
  Match,
  MatchDetailedStats,
  MatchLineupPlayer,
  Player,
  PlayerAttributes,
  PlayerCard,
  PlayerPlayStyle,
  Position,
} from '../src/types/prs.ts';
import { reconcileMatchesAndPlayers } from '../src/utils/prsLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '..', 'data', 'rofi-admin.json');

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const VALID_POSITIONS = new Set<Position | ''>([
  '',
  'GK',
  'LB',
  'CB',
  'RB',
  'CDM',
  'CM',
  'CAM',
  'LW',
  'RW',
  'ST',
]);

const VALID_ROLES = new Set(['MANAGER', 'ASSISTANT', 'PLAYER']);
const VALID_CARD_THEMES = new Set<CardTheme>([
  'gold',
  'totw',
  'class_x',
  'tots',
  'icon',
  'fut_blue',
]);
const VALID_PLAYSTYLE_TIERS = new Set(['Plus+', 'Base']);
const VALID_PLAYSTYLE_CATEGORIES = new Set([
  'Scoring',
  'Passing',
  'Defending',
  'Physical',
  'Goalkeeping',
  'Ball Control',
]);
const VALID_DIVISIONS = new Set(['Division 1', 'Division 2', 'Division 3', 'Free Agent']);

const VALID_CLUB_DIVISIONS = new Set(['Division 1', 'Division 2', 'Division 3']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

interface PersistedAdminStore {
  adminHash?: string;
  playerOverrides: Record<string, AdminPlayerOverride>;
  matchOverrides: Record<string, AdminMatchOverride>;
  clubOverrides: Record<string, AdminClubOverride>;
  siteSettings: AdminSiteSettings;
}

function getSigningSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret || EPHEMERAL_SECRET;
}

function readStore(): PersistedAdminStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { playerOverrides: {}, matchOverrides: {}, clubOverrides: {}, siteSettings: {} };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedAdminStore>;
    return {
      adminHash: typeof parsed.adminHash === 'string' ? parsed.adminHash : undefined,
      playerOverrides:
        parsed.playerOverrides && typeof parsed.playerOverrides === 'object'
          ? parsed.playerOverrides
          : {},
      matchOverrides:
        parsed.matchOverrides && typeof parsed.matchOverrides === 'object'
          ? parsed.matchOverrides
          : {},
      clubOverrides:
        parsed.clubOverrides && typeof parsed.clubOverrides === 'object'
          ? parsed.clubOverrides
          : {},
      siteSettings:
        parsed.siteSettings && typeof parsed.siteSettings === 'object' && !Array.isArray(parsed.siteSettings)
          ? parsed.siteSettings
          : {},
    };
  } catch {
    return { playerOverrides: {}, matchOverrides: {}, clubOverrides: {}, siteSettings: {} };
  }
}

function writeStore(store: PersistedAdminStore): void {
  const dir = path.dirname(STORE_PATH);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAdminBearer(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function getAdminStatus(authHeader: string | undefined): {
  configured: boolean;
  authenticated: boolean;
  viaEnv: boolean;
} {
  const store = readStore();
  const hasHash = Boolean(store.adminHash);
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const viaEnv = !hasHash && Boolean(envPass);
  const configured = hasHash || Boolean(envPass);
  const authenticated = verifyAdminBearer(authHeader);
  return { configured, authenticated, viaEnv };
}

export function claimAdminPassword(
  password: unknown
): { ok: true; token: string } | { ok: false; status: number; error: string } {
  const store = readStore();
  if (store.adminHash) {
    return {
      ok: false,
      status: 409,
      error: 'Admin password has already been claimed. Use Admin Login.',
    };
  }
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return {
      ok: false,
      status: 409,
      error: 'Admin password is already configured via ADMIN_PASSCODE.',
    };
  }
  if (typeof password !== 'string' || password.trim().length < 6 || password.length > 128) {
    return {
      ok: false,
      status: 400,
      error: 'Password must be between 6 and 128 characters.',
    };
  }

  store.adminHash = hashPasswordScrypt(password);
  writeStore(store);
  return { ok: true, token: signAdminToken() };
}

export function loginAdminPassword(
  password: unknown
): { ok: true; token: string } | { ok: false; status: number; error: string } {
  if (typeof password !== 'string' || !password) {
    return { ok: false, status: 400, error: 'Password is required.' };
  }

  const store = readStore();
  if (store.adminHash) {
    if (!verifyPasswordScrypt(password, store.adminHash)) {
      return { ok: false, status: 401, error: 'Invalid admin password.' };
    }
    return { ok: true, token: signAdminToken() };
  }

  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const ok = crypto.timingSafeEqual(sha256Digest(password), sha256Digest(envPass));
    if (!ok) return { ok: false, status: 401, error: 'Invalid admin password.' };
    return { ok: true, token: signAdminToken() };
  }

  return {
    ok: false,
    status: 409,
    error: 'No admin password claimed yet. Set up your admin password first.',
  };
}

function clampInt(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function safeStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.trim().slice(0, maxLen);
}

export function sanitizeSafeImageUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return undefined;
  if (
    /^\/uploads\/[a-z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/i.test(trimmed) ||
    /^\/crests\/[a-z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(trimmed) ||
    /^\/competitions\/[a-z0-9_-]+\.(svg|png|jpg|jpeg|webp)$/i.test(trimmed) ||
    /^\/src\/assets\/images\/[a-z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(trimmed)
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function sanitizeSafeExternalUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function sanitizePlayStyles(raw: unknown): PlayerPlayStyle[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: PlayerPlayStyle[] = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const name = safeStr(obj.name, 48);
    if (!name) continue;
    const tier = VALID_PLAYSTYLE_TIERS.has(String(obj.tier))
      ? (obj.tier as 'Plus+' | 'Base')
      : 'Base';
    const category = VALID_PLAYSTYLE_CATEGORIES.has(String(obj.category))
      ? (obj.category as PlayerPlayStyle['category'])
      : undefined;
    const note = safeStr(obj.note, 140);
    const id = safeStr(obj.id, 64) || `ps-${crypto.randomUUID().slice(0, 8)}`;
    out.push({
      id,
      name,
      tier,
      ...(category ? { category } : {}),
      ...(note ? { note } : {}),
    });
  }
  return out;
}

function sanitizeCards(raw: unknown): PlayerCard[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: PlayerCard[] = [];
  for (const item of raw.slice(0, 16)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = safeStr(obj.title, 48);
    if (!title) continue;
    const edition = VALID_CARD_THEMES.has(obj.edition as CardTheme)
      ? (obj.edition as CardTheme)
      : 'gold';
    const ovr = clampInt(obj.ovr, 1, 99) ?? 80;
    const positionLabel = safeStr(obj.positionLabel, 8);
    const imageUrl = sanitizeSafeImageUrl(obj.imageUrl);
    const pac = clampInt(obj.pac, 1, 99) ?? ovr;
    const sho = clampInt(obj.sho, 1, 99) ?? ovr;
    const pas = clampInt(obj.pas, 1, 99) ?? ovr;
    const dri = clampInt(obj.dri, 1, 99) ?? ovr;
    const def = clampInt(obj.def, 1, 99) ?? ovr;
    const phy = clampInt(obj.phy, 1, 99) ?? ovr;
    const id = safeStr(obj.id, 64) || `card-${crypto.randomUUID().slice(0, 8)}`;
    const createdAt = safeStr(obj.createdAt, 40) || new Date().toISOString();
    out.push({
      id,
      title,
      edition,
      ovr,
      ...(positionLabel ? { positionLabel } : {}),
      ...(imageUrl ? { imageUrl } : {}),
      pac,
      sho,
      pas,
      dri,
      def,
      phy,
      createdAt,
    });
  }
  return out;
}

export function sanitizePlayerOverride(raw: unknown): AdminPlayerOverride | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const clean: AdminPlayerOverride = {};

  if (obj.position !== undefined) {
    const pos = String(obj.position).trim().toUpperCase() as Position | '';
    if (!VALID_POSITIONS.has(pos)) return null;
    clean.position = pos;
  }
  if (obj.ovr !== undefined) {
    const ovr = clampInt(obj.ovr, 1, 99);
    if (ovr === undefined) return null;
    clean.ovr = ovr;
  }
  if (obj.playerClass !== undefined) {
    const cls = safeStr(obj.playerClass, 6);
    if (!cls) return null;
    clean.playerClass = cls.toUpperCase();
  }
  if (obj.wage !== undefined) {
    const wage = clampInt(obj.wage, 0, 5_000_000);
    if (wage === undefined) return null;
    clean.wage = wage;
  }
  if (obj.role !== undefined) {
    const role = String(obj.role).trim().toUpperCase();
    if (!VALID_ROLES.has(role)) return null;
    clean.role = role as AdminPlayerOverride['role'];
  }
  if (obj.clubName !== undefined) {
    const cn = safeStr(obj.clubName, 64);
    if (cn !== undefined) clean.clubName = cn.toUpperCase();
  }
  if (obj.clubId !== undefined) {
    const cid = safeStr(obj.clubId, 64);
    if (cid !== undefined) clean.clubId = cid.toLowerCase();
  }
  if (obj.division !== undefined) {
    const div = safeStr(obj.division, 32);
    if (div && VALID_DIVISIONS.has(div)) clean.division = div;
  }
  if (obj.posLock !== undefined) {
    const pl = safeStr(obj.posLock, 24);
    if (pl !== undefined) clean.posLock = pl.toUpperCase() || 'NONE';
  }
  if (obj.eligibility !== undefined) {
    const el = safeStr(obj.eligibility, 32);
    if (el !== undefined) clean.eligibility = el.toUpperCase() || 'ELIGIBLE';
  }
  if (obj.goals !== undefined) {
    const v = clampInt(obj.goals, 0, 999);
    if (v === undefined) return null;
    clean.goals = v;
  }
  if (obj.assists !== undefined) {
    const v = clampInt(obj.assists, 0, 999);
    if (v === undefined) return null;
    clean.assists = v;
  }
  if (obj.motms !== undefined) {
    const v = clampInt(obj.motms, 0, 999);
    if (v === undefined) return null;
    clean.motms = v;
  }
  if (obj.cleanSheets !== undefined) {
    const v = clampInt(obj.cleanSheets, 0, 999);
    if (v === undefined) return null;
    clean.cleanSheets = v;
  }
  if (obj.mentions !== undefined) {
    const v = clampInt(obj.mentions, 0, 999);
    if (v === undefined) return null;
    clean.mentions = v;
  }
  if (obj.avgRating !== undefined) {
    if (obj.avgRating === null) {
      clean.avgRating = null;
    } else if (typeof obj.avgRating === 'number' && Number.isFinite(obj.avgRating)) {
      clean.avgRating = Number(Math.max(0, Math.min(10, obj.avgRating)).toFixed(2));
    } else {
      return null;
    }
  }
  if (obj.bio !== undefined) {
    const b = safeStr(obj.bio, 500);
    if (b !== undefined) clean.bio = b;
  }
  if (obj.playStyles !== undefined) {
    const ps = sanitizePlayStyles(obj.playStyles);
    if (!ps) return null;
    clean.playStyles = ps;
  }
  if (obj.cards !== undefined) {
    const cards = sanitizeCards(obj.cards);
    if (!cards) return null;
    clean.cards = cards;
  }
  if (obj.attributes !== undefined) {
    const validAttrKeys = new Set<AttributeKey>([
      'acceleration', 'sprintSpeed',
      'attPosition', 'finishing', 'shotPower', 'longShots', 'volleys', 'penalties',
      'vision', 'crossing', 'fkAcc', 'shortPass', 'longPass', 'curve',
      'agility', 'balance', 'reactions', 'ballControl', 'dribbling', 'composure',
      'interceptions', 'headingAcc', 'defAware', 'standTackle', 'slideTackle',
      'jumping', 'stamina', 'strength', 'aggression',
    ]);
    if (obj.attributes === null) {
      clean.attributes = null;
    } else if (typeof obj.attributes === 'object' && !Array.isArray(obj.attributes)) {
      const attrClean: Partial<PlayerAttributes> = {};
      for (const [k, v] of Object.entries(obj.attributes as Record<string, unknown>)) {
        if (!validAttrKeys.has(k as AttributeKey)) continue;
        const n = clampInt(v, 1, 99);
        if (n !== undefined) attrClean[k as AttributeKey] = n;
      }
      clean.attributes = attrClean;
    } else {
      return null;
    }
  }

  if (obj.avatarUrl !== undefined) {
    if (obj.avatarUrl === null || obj.avatarUrl === '') {
      clean.avatarUrl = null;
    } else {
      const safeAvatar = sanitizeSafeImageUrl(obj.avatarUrl);
      if (!safeAvatar) return null;
      clean.avatarUrl = safeAvatar;
    }
  }

  return clean;
}

const VALID_MATCH_STATUS = new Set(['FT', 'LIVE', 'UPCOMING']);

function sanitizeLineupList(raw: unknown): MatchLineupPlayer[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: MatchLineupPlayer[] = [];
  for (const item of raw.slice(0, 18)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const playerId = safeStr(obj.playerId, 64);
    const username = safeStr(obj.username, 40);
    const clubId = safeStr(obj.clubId, 64) || '';
    if (!playerId || !username) continue;

    const rawPos = typeof obj.position === 'string' ? obj.position.trim().toUpperCase() : '';
    const position = VALID_POSITIONS.has(rawPos as Position | '')
      ? (rawPos as Position | '')
      : '';

    let rating: number | null = null;
    if (obj.rating !== undefined && obj.rating !== null && obj.rating !== '') {
      if (typeof obj.rating === 'number' && Number.isFinite(obj.rating)) {
        rating = Number(Math.max(0, Math.min(10, obj.rating)).toFixed(1));
      } else {
        return undefined;
      }
    }

    const goals = clampInt(obj.goals, 0, 99) ?? 0;
    const assists = clampInt(obj.assists, 0, 99) ?? 0;
    const cleanSheets = clampInt(obj.cleanSheets, 0, 10) ?? 0;
    const yellowCards = clampInt(obj.yellowCards, 0, 5) ?? 0;
    const redCards = clampInt(obj.redCards, 0, 5) ?? 0;
    const isMotm = Boolean(obj.isMotm);
    const mention = Boolean(obj.mention);

    out.push({
      playerId,
      username,
      clubId,
      position,
      rating,
      goals,
      assists,
      cleanSheets,
      isMotm,
      mention,
      yellowCards,
      redCards,
    });
  }
  return out;
}

function sanitizeDetailedStats(raw: unknown): MatchDetailedStats | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const clean: MatchDetailedStats = {};
  const setNum = (k: keyof MatchDetailedStats, min: number, max: number) => {
    const val = obj[k];
    if (val === undefined || val === null || val === '') return;
    const clamped = clampInt(val, min, max);
    if (clamped !== undefined) clean[k] = clamped;
  };
  setNum('possessionHome', 0, 100);
  setNum('shotsHome', 0, 99);
  setNum('shotsAway', 0, 99);
  setNum('shotsOnTargetHome', 0, 99);
  setNum('shotsOnTargetAway', 0, 99);
  setNum('passesHome', 0, 2000);
  setNum('passesAway', 0, 2000);
  setNum('tacklesHome', 0, 200);
  setNum('tacklesAway', 0, 200);
  setNum('savesHome', 0, 99);
  setNum('savesAway', 0, 99);
  return clean;
}

export function sanitizeMatchOverride(raw: unknown): AdminMatchOverride | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const clean: AdminMatchOverride = {};

  if (obj.status !== undefined) {
    const st = String(obj.status).trim().toUpperCase();
    if (!VALID_MATCH_STATUS.has(st)) return null;
    clean.status = st as AdminMatchOverride['status'];
  }
  if (obj.homeScore !== undefined) {
    const hs = clampInt(obj.homeScore, 0, 99);
    if (hs === undefined) return null;
    clean.homeScore = hs;
  }
  if (obj.awayScore !== undefined) {
    const as = clampInt(obj.awayScore, 0, 99);
    if (as === undefined) return null;
    clean.awayScore = as;
  }
  if (obj.dateLabel !== undefined) {
    const dl = safeStr(obj.dateLabel, 64);
    if (dl !== undefined) clean.dateLabel = dl;
  }
  if (obj.note !== undefined) {
    const n = safeStr(obj.note, 280);
    if (n !== undefined) clean.note = n;
  }
  if (obj.vodUrl !== undefined) {
    if (obj.vodUrl === '' || obj.vodUrl === null) {
      clean.vodUrl = '';
    } else {
      const url = sanitizeSafeExternalUrl(obj.vodUrl);
      if (!url) return null;
      clean.vodUrl = url;
    }
  }
  if (obj.vodDuration !== undefined) {
    const vd = safeStr(obj.vodDuration, 24);
    if (vd !== undefined) clean.vodDuration = vd;
  }
  if (obj.homeLineup !== undefined) {
    const hl = sanitizeLineupList(obj.homeLineup);
    if (!hl) return null;
    clean.homeLineup = hl;
  }
  if (obj.awayLineup !== undefined) {
    const al = sanitizeLineupList(obj.awayLineup);
    if (!al) return null;
    clean.awayLineup = al;
  }
  if (obj.detailedStats !== undefined) {
    const ds = sanitizeDetailedStats(obj.detailedStats);
    if (!ds) return null;
    clean.detailedStats = ds;
  }
  if (obj.syncPlayerStats !== undefined) {
    clean.syncPlayerStats = Boolean(obj.syncPlayerStats);
  }
  clean.updatedAt = new Date().toISOString();

  return clean;
}

export function sanitizeClubOverride(raw: unknown): AdminClubOverride | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const clean: AdminClubOverride = {};

  if (obj.name !== undefined) {
    const name = safeStr(obj.name, 64);
    if (!name) return null;
    clean.name = name.toUpperCase();
  }
  if (obj.shortName !== undefined) {
    const sn = safeStr(obj.shortName, 12);
    if (!sn) return null;
    clean.shortName = sn.toUpperCase();
  }
  if (obj.logoUrl !== undefined) {
    if (obj.logoUrl === null || obj.logoUrl === '') {
      clean.logoUrl = null;
    } else {
      const logo = sanitizeSafeImageUrl(obj.logoUrl);
      if (!logo) return null;
      clean.logoUrl = logo;
    }
  }
  if (obj.stadium !== undefined) {
    const st = safeStr(obj.stadium, 80);
    if (st !== undefined) clean.stadium = st;
  }
  if (obj.division !== undefined) {
    const div = safeStr(obj.division, 24);
    if (!div || !VALID_CLUB_DIVISIONS.has(div)) return null;
    clean.division = div as AdminClubOverride['division'];
  }
  if (obj.primaryColor !== undefined) {
    const c = safeStr(obj.primaryColor, 16);
    if (!c || !HEX_COLOR_RE.test(c)) return null;
    clean.primaryColor = c.toUpperCase();
  }
  if (obj.secondaryColor !== undefined) {
    const c = safeStr(obj.secondaryColor, 16);
    if (!c || !HEX_COLOR_RE.test(c)) return null;
    clean.secondaryColor = c.toUpperCase();
  }
  if (obj.manager !== undefined) {
    const mgr = safeStr(obj.manager, 64);
    if (mgr !== undefined) clean.manager = mgr;
  }
  if (obj.elo !== undefined) {
    const elo = clampInt(obj.elo, 0, 5000);
    if (elo === undefined) return null;
    clean.elo = elo;
  }
  if (obj.titles !== undefined) {
    const titles = clampInt(obj.titles, 0, 999);
    if (titles === undefined) return null;
    clean.titles = titles;
  }

  return clean;
}

export function sanitizeSiteSettings(raw: unknown): AdminSiteSettings | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const clean: AdminSiteSettings = {};

  if (obj.siteName !== undefined) {
    const v = safeStr(obj.siteName, 40);
    if (v !== undefined) clean.siteName = v;
  }
  if (obj.heroEyebrow !== undefined) {
    const v = safeStr(obj.heroEyebrow, 64);
    if (v !== undefined) clean.heroEyebrow = v;
  }
  if (obj.heroTitle !== undefined) {
    const v = safeStr(obj.heroTitle, 64);
    if (v !== undefined) clean.heroTitle = v;
  }
  if (obj.heroSubtitle !== undefined) {
    const v = safeStr(obj.heroSubtitle, 240);
    if (v !== undefined) clean.heroSubtitle = v;
  }
  if (obj.bentoImages !== undefined) {
    if (!obj.bentoImages || typeof obj.bentoImages !== 'object' || Array.isArray(obj.bentoImages)) {
      return null;
    }
    const bi = obj.bentoImages as Record<string, unknown>;
    const cleanBi: NonNullable<AdminSiteSettings['bentoImages']> = {};
    for (const k of ['matchCentre', 'players', 'teams', 'competitions', 'records'] as const) {
      if (bi[k] === undefined) continue;
      if (bi[k] === '' || bi[k] === null) {
        cleanBi[k] = '';
      } else {
        const u = sanitizeSafeImageUrl(bi[k]);
        if (!u) return null;
        cleanBi[k] = u;
      }
    }
    clean.bentoImages = cleanBi;
  }
  if (obj.bentoGrayscale !== undefined) {
    if (typeof obj.bentoGrayscale !== 'boolean') return null;
    clean.bentoGrayscale = obj.bentoGrayscale;
  }
  if (obj.competitionLogos !== undefined) {
    if (
      !obj.competitionLogos ||
      typeof obj.competitionLogos !== 'object' ||
      Array.isArray(obj.competitionLogos)
    ) {
      return null;
    }
    const cl = obj.competitionLogos as Record<string, unknown>;
    const cleanCl: NonNullable<AdminSiteSettings['competitionLogos']> = {};
    for (const k of ['d1', 'd2', 'd3', 'ucl', 'uel', 'uecl'] as const) {
      if (cl[k] === undefined) continue;
      if (cl[k] === '' || cl[k] === null) {
        cleanCl[k] = '';
      } else {
        const u = sanitizeSafeImageUrl(cl[k]);
        if (!u) return null;
        cleanCl[k] = u;
      }
    }
    clean.competitionLogos = cleanCl;
  }
  clean.updatedAt = new Date().toISOString();
  return clean;
}

export function getPublicPlayerOverrides(): Record<string, AdminPlayerOverride> {
  return readStore().playerOverrides;
}

export function getPublicMatchOverrides(): Record<string, AdminMatchOverride> {
  return readStore().matchOverrides;
}

export function getPublicClubOverrides(): Record<string, AdminClubOverride> {
  return readStore().clubOverrides;
}

export function getPublicSiteSettings(): AdminSiteSettings {
  return readStore().siteSettings;
}

export function upsertPlayerOverride(
  playerId: string,
  override: AdminPlayerOverride
): AdminPlayerOverride {
  const store = readStore();
  const prev = store.playerOverrides[playerId] ?? {};
  const merged: AdminPlayerOverride = {
    ...prev,
    ...override,
  };
  if (override.attributes === null) {
    delete merged.attributes;
  }
  if (override.avatarUrl === null) {
    delete merged.avatarUrl;
  }
  store.playerOverrides[playerId] = merged;
  writeStore(store);
  return merged;
}

export function upsertMatchOverride(
  matchId: string,
  override: AdminMatchOverride
): AdminMatchOverride {
  const store = readStore();
  const prev = store.matchOverrides[matchId] ?? {};
  const merged: AdminMatchOverride = {
    ...prev,
    ...override,
  };
  store.matchOverrides[matchId] = merged;
  writeStore(store);
  return merged;
}

export function upsertClubOverride(
  clubId: string,
  override: AdminClubOverride
): AdminClubOverride {
  const store = readStore();
  const prev = store.clubOverrides[clubId] ?? {};
  const merged: AdminClubOverride = {
    ...prev,
    ...override,
  };
  if (override.logoUrl === null) {
    delete merged.logoUrl;
  }
  store.clubOverrides[clubId] = merged;
  writeStore(store);
  return merged;
}

export function updateSiteSettings(patch: AdminSiteSettings): AdminSiteSettings {
  const store = readStore();
  const prev = store.siteSettings ?? {};
  const nextBento = patch.bentoImages
    ? { ...(prev.bentoImages ?? {}), ...patch.bentoImages }
    : prev.bentoImages;
  if (nextBento) {
    for (const k of Object.keys(nextBento) as Array<keyof typeof nextBento>) {
      if (!nextBento[k]) delete nextBento[k];
    }
  }
  const nextCompLogos = patch.competitionLogos
    ? { ...(prev.competitionLogos ?? {}), ...patch.competitionLogos }
    : prev.competitionLogos;
  if (nextCompLogos) {
    for (const k of Object.keys(nextCompLogos) as Array<keyof typeof nextCompLogos>) {
      if (!nextCompLogos[k]) delete nextCompLogos[k];
    }
  }
  const merged: AdminSiteSettings = {
    ...prev,
    ...patch,
    ...(nextBento && Object.keys(nextBento).length > 0 ? { bentoImages: nextBento } : {}),
    ...(nextCompLogos && Object.keys(nextCompLogos).length > 0
      ? { competitionLogos: nextCompLogos }
      : {}),
  };
  if (patch.bentoImages && (!nextBento || Object.keys(nextBento).length === 0)) {
    delete merged.bentoImages;
  }
  if (patch.competitionLogos && (!nextCompLogos || Object.keys(nextCompLogos).length === 0)) {
    delete merged.competitionLogos;
  }
  store.siteSettings = merged;
  writeStore(store);
  return merged;
}

export function applyMatchAndPlayerOverrides(
  clubs: Club[],
  basePlayers: Player[],
  baseMatches: Match[]
): { matches: Match[]; players: Player[] } {
  const store = readStore();
  return reconcileMatchesAndPlayers(
    basePlayers,
    clubs,
    baseMatches,
    store.matchOverrides,
    store.playerOverrides
  );
}
