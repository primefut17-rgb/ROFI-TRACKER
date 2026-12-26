import fs from 'node:fs';
import path from 'node:path';
import {
  BEST_XIS,
  CLUBS,
  INITIAL_ACTIVITY,
  MATCHES,
  PLAYERS,
  ROFI_CLUB_BUDGET_CAP,
} from '../src/data/prsData.ts';
import {
  ROBLOX_AVATAR_BY_ID,
  ROBLOX_AVATAR_BY_USERNAME,
} from '../src/data/robloxAvatars.ts';
import type {
  ActivityItem,
  Club,
  CupBracketsMap,
  Match,
  MatchEvent,
  MatchPlayerRating,
  Player,
  Position,
} from '../src/types/prs.ts';
import { applyMatchAndPlayerOverrides } from './adminStore.ts';

const SPREADSHEET_ID = '1JUWk3K8LX8j9fVwXXLnjwLsXUDjDpj0MNFGB1oGTMEY';
const GIDS = {
  playersheet: '210219655',
  teamsheet: '705003327',
  statistics: '1190513883',
  standings: '771650890',
  fixtures: '370113906',
  mastersheet: '210087825',
} as const;

const CACHE_TTL_MS = 30_000;
const USER_ID_RE = /^\d{1,20}$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

export type BestXIsMap = Record<
  's11-gw1-totw' | 's11-class-x',
  {
    title: string;
    subtitle: string;
    slots: Array<{ role: string; playerId: string }>;
  }
>;

const EXISTING_PLAYER_BY_NAME = new Map<string, Player>(
  PLAYERS.map((p) => [p.username.trim().toLowerCase(), p])
);

const EXISTING_CLUB_BY_NAME = new Map<string, Club>(
  CLUBS.map((c) => [c.name.trim().toUpperCase(), c])
);

export interface RofiSyncedState {
  clubs: Club[];
  players: Player[];
  matches: Match[];
  activity: ActivityItem[];
  bestXIs: BestXIsMap;
  brackets?: CupBracketsMap;
  extraAvatars: Record<string, string>;
  budgetCap: number;
  sheetLastUpdate: string;
  lastSyncedAt: string;
  source: 'google-sheets-live' | 'fallback-snapshot';
}

let cachedState: RofiSyncedState | null = null;
let cachedAtMs = 0;
let inflightSync: Promise<RofiSyncedState> | null = null;
const resolvedAvatarCache: Record<string, string> = {};

function slugify(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

function parseUsd(raw: string): number {
  const digits = raw.replace(/[^0-9-]/g, '');
  const n = Number.parseInt(digits, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function parseNum(raw: string): number {
  const cleaned = raw.replace(/[^0-9-]/g, '');
  const n = Number.parseInt(cleaned, 10);
  return Number.isFinite(n) ? n : 0;
}

function normalizeTeamName(raw: string): string {
  const upper = raw.trim().toUpperCase();
  if (!upper) return 'FREE AGENT';
  if (upper === 'ATLETICO DE MADRID') return 'ATLETICO MADRID';
  if (upper === 'OLYMPIQUE MARSEILLE') return 'OLLYMPIQUE MARSEILLE';
  if (upper === 'BAYERN MUNCHEN') return 'BAYERN MUNICH';
  return upper;
}

function clubSlugFromName(name: string): string {
  const norm = normalizeTeamName(name);
  if (norm === 'FREE AGENT' || norm === 'FA') return 'free-agent';
  if (norm === 'BAYER LEVERKUSEN') return 'bayer-leverkusen';
  if (norm === 'OLLYMPIQUE MARSEILLE') return 'marseille';
  if (norm === 'PARIS SAINT-GERMAIN') return 'psg';
  const existing = EXISTING_CLUB_BY_NAME.get(norm);
  return existing ? existing.id : slugify(norm);
}

interface GvizCell {
  v?: unknown;
  f?: string | null;
}

interface GvizResponse {
  status?: string;
  table?: {
    rows?: Array<{ c?: Array<GvizCell | null> }>;
  };
}

function cellVal(cell: GvizCell | null | undefined): string {
  if (!cell) return '';
  if (typeof cell.f === 'string' && cell.f.trim() !== '') return cell.f.trim();
  if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
  return '';
}

export function parseGvizGrid(rawText: string): string[][] {
  const match = rawText.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
  if (!match) {
    throw new Error('Unexpected Google Sheets visualization response format');
  }
  const parsed = JSON.parse(match[1]) as GvizResponse;
  if (parsed.status !== 'ok' || !parsed.table?.rows) {
    throw new Error('Google Sheets response status not ok');
  }
  return parsed.table.rows.map((row) => (row.c ?? []).map(cellVal));
}

async function fetchSheetGrid(gid: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    SPREADSHEET_ID
  )}/gviz/tq?tqx=out:json&headers=0&gid=${encodeURIComponent(gid)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    throw new Error(`Failed to fetch gid ${gid}: ${res.status}`);
  }
  const text = await res.text();
  return parseGvizGrid(text);
}

async function fetchSpreadsheetCrests(): Promise<Map<string, string>> {
  const crests = new Map<string, string>();
  const formatThumb = (url: string) => `${url.replace(/=w\d+-h\d+$/, '')}=w160-h160`;
  const IGNORED_LABELS = new Set([
    'DIVISION',
    'DIVISION 1',
    'DIVISION 2',
    'DIVISION 3',
    'POS',
    'TEAM',
    'CLUB',
    'GP',
    'PTS',
    'TBD',
    'NAME',
    'PLAYER',
    'CLASS',
    'WAGE',
    'OVR',
    'ROLE',
    'CAPTAIN',
    'VICE',
  ]);

  const extractAdjacentPairs = (html: string) => {
    const trs = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? [];
    for (const tr of trs) {
      const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
      for (let i = 0; i < tds.length - 1; i++) {
        const imgMatch = tds[i].match(
          /src="(https:\/\/docs\.google\.com\/sheets-images-rt\/[^"]+)"/
        );
        if (!imgMatch) continue;
        const nextText = tds[i + 1].replace(/<[^>]+>/g, '').trim();
        const teamName = normalizeTeamName(nextText);
        if (
          teamName &&
          /^[A-Z][A-Z0-9 .-]{2,}$/.test(teamName) &&
          !IGNORED_LABELS.has(teamName) &&
          !crests.has(teamName)
        ) {
          crests.set(teamName, formatThumb(imgMatch[1]));
        }
      }
    }
  };

  const [standingsRes, teamsRes] = await Promise.allSettled([
    fetch(
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        SPREADSHEET_ID
      )}/htmlview/sheet?headers=true&gid=${encodeURIComponent(GIDS.standings)}`,
      { signal: AbortSignal.timeout(8000) }
    ),
    fetch(
      `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        SPREADSHEET_ID
      )}/htmlview/sheet?headers=true&gid=${encodeURIComponent(GIDS.teamsheet)}`,
      { signal: AbortSignal.timeout(8000) }
    ),
  ]);

  if (standingsRes.status === 'fulfilled' && standingsRes.value.ok) {
    extractAdjacentPairs(await standingsRes.value.text());
  }

  if (teamsRes.status === 'fulfilled' && teamsRes.value.ok) {
    extractAdjacentPairs(await teamsRes.value.text());
  }

  return crests;
}

const CRESTS_DIR = path.resolve(process.cwd(), 'public', 'crests');

async function ensureLocalCrest(clubId: string, remoteUrl?: string): Promise<string | undefined> {
  const safeId = slugify(clubId);
  const localPath = path.join(CRESTS_DIR, `${safeId}.png`);
  if (fs.existsSync(localPath)) {
    return `/crests/${safeId}.png`;
  }
  if (!remoteUrl) return undefined;
  try {
    const imgRes = await fetch(remoteUrl, { signal: AbortSignal.timeout(6000) });
    if (!imgRes.ok) return undefined;
    const buf = Buffer.from(await imgRes.arrayBuffer());
    if (buf.length < 100) return undefined;
    fs.mkdirSync(CRESTS_DIR, { recursive: true });
    fs.writeFileSync(localPath, buf);
    return `/crests/${safeId}.png`;
  } catch {
    return undefined;
  }
}

function fallbackColors(seedStr: string, club?: Club): Player['avatarColors'] {
  let h = 0;
  for (let i = 0; i < seedStr.length; i++) {
    h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const skins = ['#F1C27D', '#E5B887', '#C68642', '#8D5524', '#FFDBAC'];
  const hairs = ['#18181B', '#3F271E', '#713F12', '#FACC15', '#E4E4E7'];
  return {
    skin: skins[h % skins.length],
    hair: hairs[(h >> 3) % hairs.length],
    kitPrimary: club?.primaryColor ?? '#27272A',
    kitSecondary: club?.secondaryColor ?? '#FFFFFF',
  };
}

function explicitPosFromLock(posLock: string): Position | '' {
  const up = posLock.trim().toUpperCase();
  if (!up || up === 'NONE' || up === 'FLEX') return '';
  if (up.includes('GK')) return 'GK';
  if (up.includes('CB')) return 'CB';
  if (up.includes('LB')) return 'LB';
  if (up.includes('RB')) return 'RB';
  if (up.includes('CDM')) return 'CDM';
  if (up.includes('CAM')) return 'CAM';
  if (up.includes('LW')) return 'LW';
  if (up.includes('RW')) return 'RW';
  if (up.includes('ST')) return 'ST';
  if (up === 'CM') return 'CM';
  return '';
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

async function resolveMissingRobloxAvatars(players: Player[]): Promise<Record<string, string>> {
  const extra: Record<string, string> = {};
  const missingUsernames: string[] = [];
  const missingIds = new Set<string>();

  for (const p of players) {
    const uid = p.robloxId && USER_ID_RE.test(p.robloxId) ? p.robloxId : null;
    const unameLower = p.username.trim().toLowerCase();
    const hasStatic =
      (uid && Boolean(ROBLOX_AVATAR_BY_ID[uid])) ||
      Boolean(ROBLOX_AVATAR_BY_USERNAME[unameLower]) ||
      (uid && Boolean(resolvedAvatarCache[uid])) ||
      Boolean(resolvedAvatarCache[unameLower]);

    if (!hasStatic) {
      if (uid) {
        missingIds.add(uid);
      } else if (USERNAME_RE.test(p.username.trim())) {
        missingUsernames.push(p.username.trim());
      }
    }
  }

  const resolvedIdByName: Record<string, string> = {};
  for (let i = 0; i < missingUsernames.length; i += 100) {
    const chunk = missingUsernames.slice(i, i + 100);
    try {
      const res = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: chunk, excludeBannedUsers: false }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ requestedUsername?: string; id?: number | string }>;
        };
        for (const row of data.data ?? []) {
          const uid = String(row.id ?? '');
          if (USER_ID_RE.test(uid) && row.requestedUsername) {
            resolvedIdByName[row.requestedUsername.toLowerCase()] = uid;
            missingIds.add(uid);
          }
        }
      }
    } catch {
      // ignore transient Roblox lookup errors
    }
  }

  const idList = [...missingIds];
  for (let i = 0; i < idList.length; i += 100) {
    const chunk = idList.slice(i, i + 100);
    try {
      const url = `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${chunk.join(
        ','
      )}&size=150x150&format=Png&isCircular=false`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = (await res.json()) as {
          data?: Array<{ targetId?: number | string; state?: string; imageUrl?: string }>;
        };
        for (const item of data.data ?? []) {
          if (item.state === 'Completed') {
            const safeUrl = getSafeRbxcdnUrl(item.imageUrl);
            if (safeUrl) {
              extra[String(item.targetId)] = safeUrl;
            }
          }
        }
      }
    } catch {
      // ignore transient Roblox thumbnail errors
    }
  }

  for (const [unameLower, uid] of Object.entries(resolvedIdByName)) {
    if (extra[uid]) {
      extra[unameLower] = extra[uid];
    }
  }

  for (const [k, v] of Object.entries(extra)) {
    resolvedAvatarCache[k] = v;
  }

  return { ...resolvedAvatarCache };
}

function withAdminOverrides(state: RofiSyncedState): RofiSyncedState {
  const { matches, players } = applyMatchAndPlayerOverrides(
    state.clubs,
    state.players,
    state.matches
  );
  return {
    ...state,
    matches,
    players,
  };
}

export async function syncFromGoogleSheets(forceRefresh = false): Promise<RofiSyncedState> {
  const now = Date.now();
  if (!forceRefresh && cachedState && now - cachedAtMs < CACHE_TTL_MS) {
    return withAdminOverrides(cachedState);
  }

  if (inflightSync) {
    const res = await inflightSync;
    return withAdminOverrides(res);
  }

  inflightSync = (async (): Promise<RofiSyncedState> => {
    try {
      const [
        playersGrid,
        teamsGrid,
        standingsGrid,
        fixturesGrid,
        statsGrid,
        masterGrid,
      ] = await Promise.all([
        fetchSheetGrid(GIDS.playersheet),
        fetchSheetGrid(GIDS.teamsheet),
        fetchSheetGrid(GIDS.standings),
        fetchSheetGrid(GIDS.fixtures),
        fetchSheetGrid(GIDS.statistics),
        fetchSheetGrid(GIDS.mastersheet),
      ]);

      let sheetCrests: Map<string, string> | null = null;

      // 1. Parse Teamsheet budget cap, clubs, stadiums, rosters, managers
      const rawCap = parseUsd(teamsGrid[1]?.[0] ?? '');
      const budgetCap = rawCap > 0 ? rawCap : ROFI_CLUB_BUDGET_CAP;

      interface RosterMember {
        username: string;
        role: Player['role'];
        playerClass: string;
        wage: number;
      }

      const clubRosterMap = new Map<
        string,
        {
          name: string;
          stadium: string;
          budgetUsed: number;
          rosterCount: number;
          manager: string;
          members: RosterMember[];
        }
      >();

      const clubColOffsets = [12, 32, 52, 72, 92, 112, 132, 152];
      for (let r = 0; r < teamsGrid.length - 4; r++) {
        const marker = (teamsGrid[r + 2]?.[11] ?? '').toUpperCase();
        if (marker !== 'USERNAME') continue;
        for (const col of clubColOffsets) {
          const rawName = (teamsGrid[r]?.[col] ?? '').trim();
          if (!rawName) continue;
          const clubName = normalizeTeamName(rawName);
          const stadium = (teamsGrid[r + 1]?.[col] ?? '').trim() || 'ROFI Arena';
          const members: RosterMember[] = [];
          let manager = 'TBD';

          for (let rr = r + 3; rr <= r + 16 && rr < teamsGrid.length; rr++) {
            const uname = (teamsGrid[rr]?.[col - 1] ?? '').trim();
            if (!uname) continue;
            const roleFlag = (teamsGrid[rr]?.[col - 3] ?? '').trim().toUpperCase();
            const role: Player['role'] =
              roleFlag === 'M' ? 'MANAGER' : roleFlag === 'A' ? 'ASSISTANT' : 'PLAYER';
            if (role === 'MANAGER' && manager === 'TBD') {
              manager = uname;
            }
            const pClass = (teamsGrid[rr]?.[col + 5] ?? '').trim() || 'D';
            const wage = parseUsd(teamsGrid[rr]?.[col + 7] ?? '');
            members.push({ username: uname, role, playerClass: pClass, wage });
          }

          const summaryRow = teamsGrid[r + 17] ?? [];
          const parsedBudget = parseUsd(summaryRow[col + 1] ?? '');
          const parsedCount = parseNum(summaryRow[col + 4] ?? '');
          const rosterCount =
            parsedCount > 0 || members.length === 0 ? parsedCount : members.length;
          const budgetUsed =
            parsedBudget > 0 || members.length === 0
              ? parsedBudget
              : members.reduce((sum, m) => sum + m.wage, 0);

          clubRosterMap.set(clubName, {
            name: clubName,
            stadium,
            budgetUsed,
            rosterCount,
            manager,
            members,
          });
        }
      }

      // 2. Parse Standings
      interface StandingInfo {
        division: Club['division'];
        played: number;
        maxMatches: number;
        wins: number;
        draws: number;
        losses: number;
        gf: number;
        ga: number;
        form: string[];
      }

      const standingMap = new Map<string, StandingInfo>();
      let currentDiv: Club['division'] = 'Division 1';
      for (const row of standingsGrid) {
        const divCell = (row[1] ?? '').toUpperCase();
        if (divCell.includes('DIVISION 1')) currentDiv = 'Division 1';
        else if (divCell.includes('DIVISION 2')) currentDiv = 'Division 2';
        else if (divCell.includes('DIVISION 3')) currentDiv = 'Division 3';

        const rankNum = parseNum(row[2] ?? '');
        const teamRaw = (row[4] ?? '').trim();
        if (rankNum >= 1 && rankNum <= 8 && teamRaw) {
          const teamName = normalizeTeamName(teamRaw);
          const mpRaw = row[5] ?? '0 / 7';
          const mpMatch = mpRaw.match(/(\d+)\s*\/\s*(\d+)/);
          const played = mpMatch ? parseNum(mpMatch[1]) : parseNum(mpRaw);
          const maxMatches = mpMatch ? parseNum(mpMatch[2]) : 7;
          const form = [row[15], row[16], row[17], row[18], row[19]]
            .map((v) => (v ?? '').trim().toUpperCase())
            .filter((v) => v === 'W' || v === 'D' || v === 'L');

          standingMap.set(teamName, {
            division: currentDiv,
            played,
            maxMatches,
            wins: parseNum(row[7] ?? '0'),
            draws: parseNum(row[8] ?? '0'),
            losses: parseNum(row[9] ?? '0'),
            gf: parseNum(row[10] ?? '0'),
            ga: parseNum(row[11] ?? '0'),
            form,
          });
        }
      }

      // 2b. Parse live playoff brackets (D1 -> UCL, D2 -> UEL, D3 -> UECL) from Standings cols 25/33/41
      const readBracketSlot = (rowIdx: number, colIdx: number): { name: string; score: number | null } => {
        const row = standingsGrid[rowIdx] ?? [];
        const rawTeam = (row[colIdx] ?? '').trim();
        const isEmptyOrPlaceholder = !rawTeam || /^(TBD|WINNER|1ST|2ND|3RD|4TH|BYE)/i.test(rawTeam);
        const name = isEmptyOrPlaceholder ? 'TBD' : normalizeTeamName(rawTeam);
        const rawScore = (row[colIdx + 2] ?? '').trim();
        const parsedScore = /^\d+$/.test(rawScore) ? parseNum(rawScore) : null;
        return {
          name,
          score: name === 'TBD' ? null : parsedScore,
        };
      };

      const parseCupBracket = (baseRow: number, cupLabel: 'UCL' | 'UEL' | 'UECL') => {
        const r1a = readBracketSlot(baseRow + 7, 25); // 3rd place
        const r1b = readBracketSlot(baseRow + 10, 25); // 4th place
        const sfA = readBracketSlot(baseRow + 4, 33); // Winner of Round 1
        const sfB = readBracketSlot(baseRow + 7, 33); // 2nd place
        const fA = readBracketSlot(baseRow + 1, 41); // Winner of Semi Final
        const fB = readBracketSlot(baseRow + 4, 41); // 1st place
        return {
          round1: [
            {
              home: r1a.name,
              hs: r1a.score,
              away: r1b.name,
              as: r1b.score,
              note: 'Round 1 · 3rd vs 4th',
            },
          ],
          sf: [
            {
              home: sfB.name,
              hs: sfB.score,
              away: sfA.name,
              as: sfA.score,
              note: 'Semi-Final · 2nd vs R1 Winner',
            },
          ],
          final: {
            home: fB.name,
            hs: fB.score,
            away: fA.name,
            as: fA.score,
            note: `${cupLabel} S11 Final · 1st vs SF Winner`,
          },
        };
      };

      const brackets: CupBracketsMap = {
        UCL: parseCupBracket(1, 'UCL'),
        UEL: parseCupBracket(13, 'UEL'),
        UECL: parseCupBracket(25, 'UECL'),
      };

      // 3. Build Clubs array
      const clubsMap = new Map<string, Club>();
      const allClubNames = new Set<string>([
        ...CLUBS.map((c) => c.name),
        ...clubRosterMap.keys(),
        ...standingMap.keys(),
      ]);

      for (const clubName of allClubNames) {
        const existing = EXISTING_CLUB_BY_NAME.get(clubName);
        const roster = clubRosterMap.get(clubName);
        const st = standingMap.get(clubName);
        const division: Club['division'] =
          st?.division ?? existing?.division ?? 'Division 1';
        const budgetUsed = roster?.budgetUsed ?? existing?.budgetUsed ?? 0;
        const rosterCount = roster?.rosterCount ?? existing?.rosterCount ?? 0;
        const rosterStatus: Club['rosterStatus'] =
          rosterCount >= 8 && budgetUsed <= budgetCap ? 'LEGAL' : 'NOT ENOUGH PLAYERS';
        const wins = st?.wins ?? existing?.wins ?? 0;
        const draws = st?.draws ?? existing?.draws ?? 0;
        const losses = st?.losses ?? existing?.losses ?? 0;
        const gf = st?.gf ?? existing?.gf ?? 0;
        const ga = st?.ga ?? existing?.ga ?? 0;

        const clubId = existing?.id ?? clubSlugFromName(clubName);
        const existingLocalLogo =
          existing?.logoUrl &&
          existing.logoUrl.startsWith('/crests/') &&
          fs.existsSync(path.resolve(process.cwd(), 'public', existing.logoUrl.slice(1)))
            ? existing.logoUrl
            : undefined;
        let resolvedLogo = existingLocalLogo ?? (await ensureLocalCrest(clubId));
        if (!resolvedLogo) {
          if (!sheetCrests) {
            sheetCrests = await fetchSpreadsheetCrests().catch(() => new Map<string, string>());
          }
          resolvedLogo =
            (await ensureLocalCrest(clubId, sheetCrests.get(clubName))) ?? existing?.logoUrl;
        }

        const clubObj: Club = {
          id: clubId,
          name: clubName,
          shortName: existing?.shortName ?? clubName.slice(0, 3),
          logoUrl: resolvedLogo,
          league: division,
          division,
          stadium: roster?.stadium ?? existing?.stadium ?? 'ROFI Arena',
          primaryColor: existing?.primaryColor ?? '#27272A',
          secondaryColor: existing?.secondaryColor ?? '#FFFFFF',
          played: st?.played ?? existing?.played ?? 0,
          maxMatches: st?.maxMatches ?? existing?.maxMatches ?? 7,
          wins,
          draws,
          losses,
          gf,
          ga,
          elo: existing?.elo ?? 1500 + wins * 25 + (gf - ga) * 3,
          titles: existing?.titles ?? 0,
          manager:
            roster && roster.manager !== 'TBD'
              ? roster.manager
              : existing?.manager ?? 'TBD',
          budgetUsed,
          budgetLeft: budgetCap - budgetUsed,
          budgetLimit: budgetCap,
          rosterCount,
          rosterStatus,
          form: st?.form ?? existing?.form ?? [],
          recruitingPositions: existing?.recruitingPositions ?? ['ST', 'CM', 'CB', 'GK'],
        };
        clubsMap.set(clubName, clubObj);
      }
      const clubs = [...clubsMap.values()];

      // 4. Parse Mastersheet player stats & Statistics leaders
      interface PlayerStatLine {
        username: string;
        teamName: string;
        division: Club['division'];
        goals: number;
        assists: number;
        cleanSheets: number;
        motms: number;
        mentions: number;
        yellowCards: number;
        redCards: number;
      }

      const masterStatsByUser = new Map<string, PlayerStatLine>();
      const masterBlocks: Array<{ startCol: number; division: Club['division'] }> = [
        { startCol: 24, division: 'Division 1' },
        { startCol: 37, division: 'Division 2' },
        { startCol: 50, division: 'Division 3' },
        { startCol: 63, division: 'Division 1' }, // UCL
        { startCol: 76, division: 'Division 2' }, // UEL
        { startCol: 89, division: 'Division 3' }, // UECL
      ];

      for (let r = 5; r < masterGrid.length; r++) {
        const row = masterGrid[r] ?? [];
        for (const block of masterBlocks) {
          const uname = (row[block.startCol] ?? '').trim();
          if (!uname || uname.toUpperCase() === 'USER') continue;
          const teamName = normalizeTeamName(row[block.startCol + 1] ?? '');
          const g = parseNum(row[block.startCol + 3] ?? '0');
          const a = parseNum(row[block.startCol + 4] ?? '0');
          const cs = parseNum(row[block.startCol + 5] ?? '0');
          const motm = parseNum(row[block.startCol + 6] ?? '0');
          const ment = parseNum(row[block.startCol + 7] ?? '0');
          const yc = parseNum(row[block.startCol + 8] ?? '0');
          const rc = parseNum(row[block.startCol + 9] ?? '0');

          if (g + a + cs + motm + ment + yc + rc <= 0) continue;

          const key = uname.toLowerCase();
          const prev = masterStatsByUser.get(key);
          if (prev) {
            prev.goals += g;
            prev.assists += a;
            prev.cleanSheets += cs;
            prev.motms += motm;
            prev.mentions += ment;
            prev.yellowCards += yc;
            prev.redCards += rc;
          } else {
            masterStatsByUser.set(key, {
              username: uname,
              teamName,
              division: block.division,
              goals: g,
              assists: a,
              cleanSheets: cs,
              motms: motm,
              mentions: ment,
              yellowCards: yc,
              redCards: rc,
            });
          }
        }
      }

      const statBlocks = [
        { rankCol: 1, nameCol: 3, valCol: 5, field: 'goals' as const },
        { rankCol: 7, nameCol: 9, valCol: 11, field: 'assists' as const },
        { rankCol: 13, nameCol: 15, valCol: 17, field: 'cleanSheets' as const },
        { rankCol: 19, nameCol: 21, valCol: 23, field: 'motms' as const },
      ];
      for (let r = 2; r < statsGrid.length; r++) {
        const row = statsGrid[r] ?? [];
        for (const blk of statBlocks) {
          const rankCell = (row[blk.rankCol] ?? '').trim();
          const isNumericRank = /^(?:#)?(?:[1-9]|10)$/.test(rankCell);
          if (!isNumericRank) continue;
          const uname = (row[blk.nameCol] ?? '').trim();
          if (!uname || /^(PLAYER|GOALS|ASSISTS|CLEAN|MOTM|GOAL|ASSIST)/i.test(uname)) continue;
          const val = parseNum(row[blk.valCol] ?? '');
          if (val <= 0) continue;
          const key = uname.toLowerCase();
          const existingStat = masterStatsByUser.get(key);
          if (existingStat) {
            existingStat[blk.field] = Math.max(existingStat[blk.field], val);
          } else {
            const teamCell = row[blk.nameCol + 1] ?? '';
            const cleanTeam = teamCell === '⊗' ? 'FREE AGENT' : teamCell;
            const tn = normalizeTeamName(cleanTeam);
            const stDiv = clubsMap.get(tn)?.division ?? 'Division 1';
            const line: PlayerStatLine = {
              username: uname,
              teamName: tn,
              division: stDiv,
              goals: 0,
              assists: 0,
              cleanSheets: 0,
              motms: 0,
              mentions: 0,
              yellowCards: 0,
              redCards: 0,
            };
            line[blk.field] = val;
            masterStatsByUser.set(key, line);
          }
        }
      }

      // 5. Parse Playersheet
      let sheetLastUpdate = '13/12/2026';
      const playersByKey = new Map<string, Player>();

      const rosterLookup = new Map<string, { clubName: string; member: RosterMember }>();
      for (const [cName, rInfo] of clubRosterMap.entries()) {
        for (const m of rInfo.members) {
          rosterLookup.set(m.username.trim().toLowerCase(), {
            clubName: cName,
            member: m,
          });
        }
      }

      for (let r = 0; r < playersGrid.length; r++) {
        const row = playersGrid[r] ?? [];
        const updateCell = row[1] ?? '';
        if (updateCell.toLowerCase().includes('last update:')) {
          sheetLastUpdate = updateCell.replace(/last update:\s*/i, '').trim();
          continue;
        }
        const uname = (row[5] ?? '').trim();
        const ovrRaw = (row[7] ?? '').trim();
        if (!uname || !/^\d+$/.test(ovrRaw)) continue;

        const key = uname.toLowerCase();
        const uidRaw = (row[3] ?? '').trim();
        const robloxId = USER_ID_RE.test(uidRaw) ? uidRaw : undefined;
        const ovr = parseNum(ovrRaw);
        const pClass = (row[8] ?? '').trim() || 'D';
        const sheetClub = normalizeTeamName(row[10] ?? 'FREE AGENT');
        const sheetRoleRaw = (row[12] ?? 'PLAYER').trim().toUpperCase();
        const sheetRole: Player['role'] =
          sheetRoleRaw === 'MANAGER'
            ? 'MANAGER'
            : sheetRoleRaw === 'ASSISTANT'
            ? 'ASSISTANT'
            : 'PLAYER';
        const totalWage = parseUsd(row[15] ?? '');
        const baseWage = parseUsd(row[13] ?? '');
        const wage = totalWage > 0 ? totalWage : baseWage;
        const eligibility = (row[16] ?? '').trim() || 'ELIGIBLE';
        const posLock = (row[17] ?? '').trim() || 'NONE';

        const rosterMatch = rosterLookup.get(key);
        const clubName = rosterMatch?.clubName ?? sheetClub;
        const clubObj = clubsMap.get(clubName);
        const clubId = clubObj ? clubObj.id : clubSlugFromName(clubName);
        const division = clubObj ? clubObj.division : 'Free Agent';
        const role = rosterMatch?.member.role ?? sheetRole;
        const finalWage =
          rosterMatch && rosterMatch.member.wage > 0 ? rosterMatch.member.wage : wage;

        const prev = playersByKey.get(key);
        if (prev) {
          if (!prev.robloxId && robloxId) prev.robloxId = robloxId;
          if (ovr > prev.ovr) {
            prev.ovr = ovr;
            prev.playerClass = pClass;
            prev.wage = finalWage;
            prev.marketCost = finalWage;
          }
          continue;
        }

        const existing = EXISTING_PLAYER_BY_NAME.get(key);
        const stat = masterStatsByUser.get(key);
        const goals = stat?.goals ?? 0;
        const assists = stat?.assists ?? 0;
        const cleanSheets = stat?.cleanSheets ?? 0;
        const motms = stat?.motms ?? 0;
        const mentions = stat?.mentions ?? 0;
        const yellowCards = stat?.yellowCards ?? 0;
        const redCards = stat?.redCards ?? 0;

        const hasPlayedStats =
          goals + assists + motms + cleanSheets + mentions + yellowCards + redCards > 0;
        // ROFI Score & avgRating are the simple mean of 1–10 match ratings (sum / count)
        const avgRating: number | null = null;
        const prsScore = 0;

        const playerObj: Player = {
          id: existing?.id ?? slugify(uname),
          username: uname,
          clubId,
          clubName,
          division,
          position: explicitPosFromLock(posLock),
          nationality: existing?.nationality ?? 'ROFI',
          ovr,
          playerClass: pClass,
          wage: finalWage,
          role,
          robloxId: robloxId ?? existing?.robloxId,
          eligibility,
          posLock,
          prsScore,
          avgRating,
          goals,
          assists,
          motms,
          cleanSheets,
          mentions,
          yellowCards,
          redCards,
          matchesPlayed: hasPlayedStats ? 1 : 0,
          wins: hasPlayedStats && clubObj ? clubObj.wins : 0,
          winRate:
            hasPlayedStats && clubObj && clubObj.played > 0
              ? Math.round((clubObj.wins / clubObj.played) * 100)
              : 0,
          marketCost: finalWage,
          availability: clubId === 'free-agent' ? 'Looking for Club' : 'Signed',
          seasons: existing?.seasons ?? 1,
          trophies: existing?.trophies ?? 0,
          avatarColors: existing?.avatarColors ?? fallbackColors(uname, clubObj),
          bio:
            existing?.bio ??
            `${uname} · Class ${pClass} (${ovr} OVR) · ${clubName} (${role}).`,
        };
        playersByKey.set(key, playerObj);
      }

      const players = [...playersByKey.values()];

      // 6. Parse Fixtures & reconcile with Standings + Mastersheet ratings
      const playerByLower = new Map<string, Player>(
        players.map((p) => [p.username.toLowerCase(), p])
      );
      const ratingsByClubDiv = new Map<string, PlayerStatLine[]>();
      for (const st of masterStatsByUser.values()) {
        const cKey = `${st.division}::${st.teamName}`;
        const list = ratingsByClubDiv.get(cKey) ?? [];
        list.push(st);
        ratingsByClubDiv.set(cKey, list);
      }

      const parsedMatches: Match[] = [];
      let currentGw = 1;
      for (const row of fixturesGrid) {
        const gwCell = row[1] ?? '';
        const gwMatch = gwCell.match(/GAMEWEEK\s+(\d+)/i);
        if (gwMatch) {
          currentGw = parseNum(gwMatch[1]) || 1;
        }
        const divRaw = (row[2] ?? '').trim().toUpperCase();
        const isDivMatch = /^(?:D|DIVISION\s+)[123]$/.test(divRaw);
        const isEuroMatch = /^(?:UCL|UEL|UECL|CHAMPIONS(?:\s+LEAGUE)?|EUROPA(?:\s+LEAGUE)?|CONFERENCE(?:\s+LEAGUE)?)$/.test(
          divRaw
        );
        if (!isDivMatch && !isEuroMatch) continue;
        const isV7Row = /^D[123]$/.test(divRaw) || isEuroMatch;
        const homeRaw = (isV7Row ? row[3] ?? '' : row[5] ?? '').trim();
        const awayRaw = (row[7] ?? '').trim();
        if (!homeRaw || !awayRaw) continue;

        const homeName = normalizeTeamName(homeRaw);
        const awayName = normalizeTeamName(awayRaw);
        const homeClub = clubsMap.get(homeName);
        const awayClub = clubsMap.get(awayName);
        const competition: string = isEuroMatch
          ? divRaw.startsWith('UECL') || divRaw.startsWith('CONFERENCE')
            ? 'UECL'
            : divRaw.startsWith('UEL') || divRaw.startsWith('EUROPA')
            ? 'UEL'
            : 'UCL'
          : divRaw === 'D1' || divRaw === 'DIVISION 1'
          ? 'Division 1'
          : divRaw === 'D2' || divRaw === 'DIVISION 2'
          ? 'Division 2'
          : 'Division 3';
        const division: Club['division'] =
          homeClub?.division ??
          (competition === 'Division 2' || competition === 'UEL'
            ? 'Division 2'
            : competition === 'Division 3' || competition === 'UECL'
            ? 'Division 3'
            : 'Division 1');

        const scoreCell = (isV7Row ? row[8] ?? '' : row[3] ?? '0-0').trim();
        const scoreParts = scoreCell.match(/^(\d+)\s*-\s*(\d+)$/);
        let homeScore = scoreParts ? parseNum(scoreParts[1]) : 0;
        let awayScore = scoreParts ? parseNum(scoreParts[2]) : 0;

        const homePlayed = homeClub?.played ?? 0;
        const awayPlayed = awayClub?.played ?? 0;
        const status: Match['status'] =
          scoreParts || (homePlayed >= currentGw && awayPlayed >= currentGw) ? 'FT' : 'UPCOMING';

        if (
          status === 'FT' &&
          homeScore === 0 &&
          awayScore === 0 &&
          homeClub &&
          awayClub &&
          homeClub.played === 1 &&
          awayClub.played === 1 &&
          homeClub.gf === awayClub.ga &&
          homeClub.ga === awayClub.gf &&
          (homeClub.gf > 0 || homeClub.ga > 0)
        ) {
          homeScore = homeClub.gf;
          awayScore = homeClub.ga;
        }

        const homeId = homeClub?.id ?? clubSlugFromName(homeName);
        const awayId = awayClub?.id ?? clubSlugFromName(awayName);
        const matchId = `rofi-gw${currentGw}-${slugify(homeClub?.shortName ?? homeId)}-${slugify(
          awayClub?.shortName ?? awayId
        )}`;
        const existingMatch = MATCHES.find((m) => m.id === matchId);

        const ratings: MatchPlayerRating[] = [];
        const events: MatchEvent[] = [];

        if (status === 'FT') {
          const homeStats =
            currentGw === 1
              ? ratingsByClubDiv.get(`${division}::${homeName}`) ?? []
              : [];
          const awayStats =
            currentGw === 1
              ? ratingsByClubDiv.get(`${division}::${awayName}`) ?? []
              : [];
          for (const [list, cId] of [
            [homeStats, homeId] as const,
            [awayStats, awayId] as const,
          ]) {
            for (const st of list) {
              const pObj = playerByLower.get(st.username.toLowerCase());
              ratings.push({
                playerId: pObj?.id ?? slugify(st.username),
                username: st.username,
                clubId: cId,
                position: pObj?.position ?? '',
                rating: null,
                goals: st.goals,
                assists: st.assists,
                cleanSheets: st.cleanSheets,
                isMotm: st.motms > 0,
                mention: st.mentions > 0,
                yellowCards: st.yellowCards,
                redCards: st.redCards,
              });
              if (st.goals > 0) {
                events.push({
                  minute: 15 + ((events.length * 13) % 72),
                  type: 'goal',
                  playerId: pObj?.id ?? slugify(st.username),
                  playerName: st.username,
                  clubId: cId,
                  detail: st.goals > 1 ? `${st.goals} goals` : 'Goal',
                });
              }
              if (st.motms > 0) {
                events.push({
                  minute: 90,
                  type: 'motm',
                  playerId: pObj?.id ?? slugify(st.username),
                  playerName: st.username,
                  clubId: cId,
                  detail: 'Man of the Match',
                });
              }
            }
          }
          ratings.sort(
            (a, b) =>
              (b.goals + b.assists + (b.isMotm ? 2 : 0)) -
              (a.goals + a.assists + (a.isMotm ? 2 : 0))
          );
        }

        parsedMatches.push({
          id: matchId,
          competition,
          stage: isEuroMatch ? `${competition} · GW${currentGw}` : `Gameweek ${currentGw}`,
          gameweek: currentGw,
          season: 'S11',
          status,
          dateLabel: `GW${currentGw} · ${competition}`,
          homeClubId: homeId,
          homeClubName: homeName,
          homeScore,
          awayClubId: awayId,
          awayClubName: awayName,
          awayScore,
          note: existingMatch?.note,
          events: events.length > 0 ? events : existingMatch?.events ?? [],
          ratings: ratings.length > 0 ? ratings : existingMatch?.ratings ?? [],
        });
      }

      const matches = parsedMatches.length > 0 ? parsedMatches : MATCHES;

      // 7. Build dynamic Activity & Best XIs
      const activity: ActivityItem[] = [];
      const ftMatches = matches.filter((m) => m.status === 'FT');
      for (const m of ftMatches) {
        for (const r of m.ratings.slice(0, 2)) {
          const club = clubs.find((c) => c.id === r.clubId);
          const parts: string[] = [];
          if (r.goals > 0) parts.push(`${r.goals}G`);
          if (r.assists > 0) parts.push(`${r.assists}A`);
          if (r.cleanSheets && r.cleanSheets > 0) parts.push(`${r.cleanSheets} CS`);
          if (r.isMotm) parts.push('MOTM');
          activity.push({
            id: `act-${m.id}-${r.playerId}`,
            type: 'match',
            actorId: r.playerId,
            actorName: r.username,
            clubId: club?.id,
            clubName: club?.name,
            ...(typeof r.rating === 'number' ? { rating: r.rating } : {}),
            mention: Boolean(r.mention),
            matchSummary: `${m.competition} · GW${m.gameweek ?? 1}: ${m.homeClubName} ${
              m.homeScore
            } – ${m.awayScore} ${m.awayClubName}${
              parts.length ? ` (${parts.join(', ')})` : ''
            }`,
            matchId: m.id,
            timeAgo: `GW${m.gameweek ?? 1}`,
          });
        }
      }
      activity.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));

      const statLeadersXI = [...players]
        .sort((a, b) => b.prsScore - a.prsScore)
        .slice(0, 11)
        .map((p, idx) => ({
          role: (
            ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'ST', 'RW'] as Position[]
          )[idx],
          playerId: p.id,
        }));

      const ovrXI = [...players]
        .sort((a, b) => b.ovr - a.ovr || b.wage - a.wage)
        .slice(0, 11)
        .map((p) => ({
          role: `${p.playerClass} · ${p.ovr}`,
          playerId: p.id,
        }));

      const bestXIs: BestXIsMap = {
        's11-gw1-totw': {
          title: 'ROFI S11 · Stat Leaders XI',
          subtitle: `Synced live from Google Sheet (${sheetLastUpdate}).`,
          slots: statLeadersXI,
        },
        's11-class-x': {
          title: 'ROFI S11 · Highest Rated XI',
          subtitle: 'Top OVR & Class X / S+ / S players from the ROFI26 Playersheet.',
          slots: ovrXI,
        },
      };

      const extraAvatars = await resolveMissingRobloxAvatars(players);

      const snapshot: RofiSyncedState = {
        clubs,
        players,
        matches,
        activity: activity.length > 0 ? activity.slice(0, 24) : INITIAL_ACTIVITY,
        bestXIs,
        brackets,
        extraAvatars,
        budgetCap,
        sheetLastUpdate,
        lastSyncedAt: new Date().toISOString(),
        source: 'google-sheets-live',
      };

      cachedState = snapshot;
      cachedAtMs = Date.now();
      return withAdminOverrides(snapshot);
    } catch (err) {
      console.warn('Google Sheets sync failed, keeping fallback/cache:', err);
      if (cachedState) return withAdminOverrides(cachedState);
      return withAdminOverrides({
        clubs: CLUBS,
        players: PLAYERS,
        matches: MATCHES,
        activity: INITIAL_ACTIVITY,
        bestXIs: BEST_XIS,
        extraAvatars: {},
        budgetCap: ROFI_CLUB_BUDGET_CAP,
        sheetLastUpdate: '13/12/2026',
        lastSyncedAt: new Date().toISOString(),
        source: 'fallback-snapshot',
      });
    } finally {
      inflightSync = null;
    }
  })();

  const res = await inflightSync;
  return withAdminOverrides(res);
}
