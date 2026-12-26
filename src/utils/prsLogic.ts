import {
  ActivityItem,
  AdminClubOverride,
  AdminMatchOverride,
  AdminPlayerOverride,
  Club,
  CompetitionInfo,
  Match,
  MatchEvent,
  MatchLineupPlayer,
  MatchPlayerRating,
  Player,
  Position,
  SearchResultItem,
} from '../types/prs';

export type PlayerSortKey =
  | 'prsScore'
  | 'ovr'
  | 'goals'
  | 'assists'
  | 'cleanSheets'
  | 'motms'
  | 'mentions'
  | 'wage';

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function getClassBadgeStyle(playerClass: string): string {
  const cls = playerClass.trim().toUpperCase();
  if (cls === 'X') {
    return 'bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white border border-fuchsia-300/60 shadow-sm shadow-fuchsia-500/25';
  }
  if (cls === 'S+') {
    return 'bg-amber-300 text-[#09090B] border border-amber-100';
  }
  if (cls === 'S') {
    return 'bg-amber-400 text-[#09090B] border border-amber-300/80';
  }
  if (cls.startsWith('S')) {
    return 'bg-amber-500 text-[#09090B] border border-amber-400/70';
  }
  if (cls === 'A+') {
    return 'bg-emerald-400 text-[#09090B] border border-emerald-200/80';
  }
  if (cls === 'A') {
    return 'bg-emerald-500 text-[#09090B] border border-emerald-400/70';
  }
  if (cls.startsWith('A')) {
    return 'bg-emerald-700 text-emerald-50 border border-emerald-400/50';
  }
  if (cls === 'B+') {
    return 'bg-sky-400 text-[#09090B] border border-sky-200/80';
  }
  if (cls === 'B') {
    return 'bg-sky-500 text-[#09090B] border border-sky-400/70';
  }
  if (cls.startsWith('B')) {
    return 'bg-blue-600 text-white border border-blue-400/60';
  }
  if (cls === 'C+') {
    return 'bg-orange-400 text-[#09090B] border border-orange-200/80';
  }
  if (cls === 'C') {
    return 'bg-orange-500 text-[#09090B] border border-orange-400/70';
  }
  if (cls.startsWith('C')) {
    return 'bg-orange-700 text-orange-100 border border-orange-500/60';
  }
  return 'bg-zinc-700/80 text-zinc-200 border border-white/15';
}

export function getClassTextColor(playerClass: string): string {
  const cls = playerClass.trim().toUpperCase();
  if (cls === 'X') return 'text-fuchsia-400';
  if (cls === 'S+') return 'text-amber-300';
  if (cls.startsWith('S')) return 'text-amber-400';
  if (cls === 'A+') return 'text-emerald-300';
  if (cls.startsWith('A')) return 'text-emerald-400';
  if (cls === 'B+') return 'text-sky-300';
  if (cls === 'B') return 'text-sky-400';
  if (cls.startsWith('B')) return 'text-blue-400';
  if (cls === 'C+') return 'text-orange-300';
  if (cls.startsWith('C')) return 'text-orange-400';
  return 'text-zinc-400';
}

export function searchEntities(
  query: string,
  players: Player[],
  clubs: Club[],
  competitions: CompetitionInfo[],
  limit = 10
): SearchResultItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const playerMatches: SearchResultItem[] = players
    .filter(
      (p) =>
        p.username.toLowerCase().includes(q) ||
        p.clubName.toLowerCase().includes(q) ||
        p.playerClass.toLowerCase() === q
    )
    .map((p) => ({
      kind: 'player',
      id: p.id,
      label: p.username,
      sublabel: `${p.playerClass} (${p.ovr}) · ${p.clubName} · ${formatUsd(p.wage)}`,
    }));

  const clubMatches: SearchResultItem[] = clubs
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.league.toLowerCase().includes(q) ||
        c.stadium.toLowerCase().includes(q)
    )
    .map((c) => ({
      kind: 'club',
      id: c.id,
      label: c.name,
      sublabel: `${c.division} · ${c.stadium}`,
    }));

  const compMatches: SearchResultItem[] = competitions
    .filter((comp) => comp.name.toLowerCase().includes(q))
    .map((comp) => ({
      kind: 'competition',
      id: comp.slug,
      label: comp.name,
      sublabel: `${comp.season} · ${comp.teamsCount} teams`,
    }));

  return [...clubMatches, ...compMatches, ...playerMatches].slice(0, limit);
}

export function rankPlayers(
  players: Player[],
  sortBy: PlayerSortKey = 'prsScore',
  filters: {
    query?: string;
    position?: Position | 'ALL';
    clubId?: string | 'ALL';
    division?: string | 'ALL';
    playerClass?: string | 'ALL';
  } = {}
): Player[] {
  const q = (filters.query || '').trim().toLowerCase();
  return players
    .filter((p) => {
      if (
        q &&
        !p.username.toLowerCase().includes(q) &&
        !p.clubName.toLowerCase().includes(q) &&
        !(p.robloxId && p.robloxId.includes(q))
      ) {
        return false;
      }
      if (filters.position && filters.position !== 'ALL' && p.position !== filters.position) {
        return false;
      }
      if (filters.clubId && filters.clubId !== 'ALL' && p.clubId !== filters.clubId) {
        return false;
      }
      if (filters.division && filters.division !== 'ALL' && p.division !== filters.division) {
        return false;
      }
      if (
        filters.playerClass &&
        filters.playerClass !== 'ALL' &&
        p.playerClass !== filters.playerClass
      ) {
        return false;
      }
      return true;
    })
    .slice()
    .sort((a, b) => {
      const diff = b[sortBy] - a[sortBy];
      if (diff !== 0) return diff;
      if (b.ovr !== a.ovr) return b.ovr - a.ovr;
      return b.prsScore - a.prsScore;
    });
}

export interface StandingRow {
  rank: number;
  club: Club;
  points: number;
  gd: number;
}

export function computeLeagueStandings(clubs: Club[], leagueName: string): StandingRow[] {
  const filtered =
    leagueName === 'All Leagues' || leagueName === 'All Divisions'
      ? clubs
      : clubs.filter((c) => c.league === leagueName || c.division === leagueName);

  const sorted = filtered
    .slice()
    .sort((a, b) => {
      const ptsA = a.wins * 3 + a.draws;
      const ptsB = b.wins * 3 + b.draws;
      if (ptsB !== ptsA) return ptsB - ptsA;
      const gdA = a.gf - a.ga;
      const gdB = b.gf - b.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return b.elo - a.elo;
    });

  return sorted.map((club, idx) => ({
    rank: idx + 1,
    club,
    points: club.wins * 3 + club.draws,
    gd: club.gf - club.ga,
  }));
}

export interface ClubH2HSummary {
  clubAId: string;
  clubBId: string;
  clubAWins: number;
  draws: number;
  clubBWins: number;
  clubAGoals: number;
  clubBGoals: number;
  matches: Match[];
}

export function computeClubH2H(
  clubAId: string,
  clubBId: string,
  matches: Match[]
): ClubH2HSummary {
  const relevant = matches.filter(
    (m) =>
      m.status === 'FT' &&
      ((m.homeClubId === clubAId && m.awayClubId === clubBId) ||
        (m.homeClubId === clubBId && m.awayClubId === clubAId))
  );

  let clubAWins = 0;
  let draws = 0;
  let clubBWins = 0;
  let clubAGoals = 0;
  let clubBGoals = 0;

  for (const m of relevant) {
    const aIsHome = m.homeClubId === clubAId;
    const scoreA = aIsHome ? m.homeScore : m.awayScore;
    const scoreB = aIsHome ? m.awayScore : m.homeScore;
    clubAGoals += scoreA;
    clubBGoals += scoreB;
    if (scoreA > scoreB) clubAWins += 1;
    else if (scoreB > scoreA) clubBWins += 1;
    else draws += 1;
  }

  return {
    clubAId,
    clubBId,
    clubAWins,
    draws,
    clubBWins,
    clubAGoals,
    clubBGoals,
    matches: relevant,
  };
}

export interface SquadBudgetResult {
  totalCost: number;
  remaining: number;
  isOverBudget: boolean;
  filledCount: number;
  avgScore: number;
}

export function validateSquadBudget(
  slots: Array<Player | null>,
  budgetLimit: number
): SquadBudgetResult {
  const filled = slots.filter((p): p is Player => p !== null);
  const totalCost = filled.reduce((sum, p) => sum + p.marketCost, 0);
  const avgScore =
    filled.length > 0
      ? Number((filled.reduce((sum, p) => sum + p.ovr, 0) / filled.length).toFixed(1))
      : 0;

  return {
    totalCost,
    remaining: budgetLimit - totalCost,
    isOverBudget: totalCost > budgetLimit,
    filledCount: filled.length,
    avgScore,
  };
}

export function filterActivityFeed(
  events: ActivityItem[],
  mode: 'following' | 'global',
  followedIds: string[]
): ActivityItem[] {
  if (mode === 'global') return events;
  const set = new Set(followedIds);
  return events.filter(
    (item) =>
      set.has(item.actorId) ||
      (item.targetId ? set.has(item.targetId) : false) ||
      (item.clubId ? set.has(item.clubId) : false)
  );
}

export function getRatingTone(rating: number): {
  label: string;
  textClass: string;
  bgClass: string;
} {
  if (rating >= 8.0) {
    return {
      label: 'MOTM Tier',
      textClass: 'text-white',
      bgClass: 'bg-white/15',
    };
  }
  if (rating >= 7.0) {
    return {
      label: 'Strong',
      textClass: 'text-emerald-400',
      bgClass: 'bg-emerald-400/15',
    };
  }
  if (rating >= 6.0) {
    return {
      label: 'Solid',
      textClass: 'text-amber-400',
      bgClass: 'bg-amber-400/15',
    };
  }
  return {
    label: 'Below Avg',
    textClass: 'text-rose-400',
    bgClass: 'bg-rose-400/15',
  };
}

export function isGoalkeeper(player: Pick<Player, 'position' | 'posLock'>): boolean {
  if (player.position === 'GK') return true;
  return (player.posLock || '').trim().toUpperCase().includes('GK');
}

export function computePrsScore(
  ratingsOrStats:
    | Array<number | null | undefined>
    | { avgRating?: number | null }
): number {
  if (Array.isArray(ratingsOrStats)) {
    const valid = ratingsOrStats.filter(
      (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10
    );
    if (valid.length === 0) return 0;
    return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(2));
  }
  const avg = ratingsOrStats.avgRating;
  return typeof avg === 'number' && Number.isFinite(avg)
    ? Number(Math.max(0, Math.min(10, avg)).toFixed(2))
    : 0;
}

export function applyPlayerOverrides(
  players: Player[],
  clubs: Club[],
  overrides: Record<string, AdminPlayerOverride>
): Player[] {
  if (!overrides || Object.keys(overrides).length === 0) {
    return players.map((p) => ({
      ...p,
      playStyles: p.playStyles ?? [],
      cards: p.cards ?? [],
    }));
  }

  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const clubByName = new Map(clubs.map((c) => [c.name.trim().toUpperCase(), c]));

  return players.map((p) => {
    const ov = overrides[p.id];
    if (!ov) {
      return {
        ...p,
        playStyles: p.playStyles ?? [],
        cards: p.cards ?? [],
      };
    }

    const nextOvr = typeof ov.ovr === 'number' ? ov.ovr : p.ovr;
    const nextGoals = typeof ov.goals === 'number' ? ov.goals : p.goals;
    const nextAssists = typeof ov.assists === 'number' ? ov.assists : p.assists;
    const nextMotms = typeof ov.motms === 'number' ? ov.motms : p.motms;
    const nextCleanSheets = typeof ov.cleanSheets === 'number' ? ov.cleanSheets : p.cleanSheets;
    const nextMentions = typeof ov.mentions === 'number' ? ov.mentions : p.mentions;
    const nextWage = typeof ov.wage === 'number' ? ov.wage : p.wage;

    let nextClubId = ov.clubId !== undefined ? ov.clubId : p.clubId;
    let nextClubName = ov.clubName !== undefined ? ov.clubName : p.clubName;
    let nextDivision = ov.division !== undefined ? ov.division : p.division;

    if (ov.clubId && clubById.has(ov.clubId)) {
      const matched = clubById.get(ov.clubId)!;
      nextClubId = matched.id;
      nextClubName = ov.clubName ?? matched.name;
      nextDivision = ov.division ?? matched.division;
    } else if (ov.clubName) {
      const upper = ov.clubName.trim().toUpperCase();
      if (upper === 'FREE AGENT' || upper === 'FA') {
        nextClubId = 'free-agent';
        nextClubName = 'FREE AGENT';
        nextDivision = ov.division ?? 'Free Agent';
      } else if (clubByName.has(upper)) {
        const matched = clubByName.get(upper)!;
        nextClubId = matched.id;
        nextClubName = matched.name;
        nextDivision = ov.division ?? matched.division;
      }
    }

    return {
      ...p,
      position: ov.position !== undefined ? ov.position : p.position,
      ovr: nextOvr,
      playerClass: ov.playerClass !== undefined ? ov.playerClass : p.playerClass,
      wage: nextWage,
      marketCost: nextWage,
      role: ov.role !== undefined ? ov.role : p.role,
      clubId: nextClubId,
      clubName: nextClubName,
      division: nextDivision,
      availability: nextClubId === 'free-agent' ? 'Looking for Club' : 'Signed',
      posLock: ov.posLock !== undefined ? ov.posLock : p.posLock,
      eligibility: ov.eligibility !== undefined ? ov.eligibility : p.eligibility,
      goals: nextGoals,
      assists: nextAssists,
      motms: nextMotms,
      cleanSheets: nextCleanSheets,
      mentions: nextMentions,
      avgRating: ov.avgRating !== undefined ? ov.avgRating : p.avgRating,
      prsScore: computePrsScore({
        avgRating: ov.avgRating !== undefined ? ov.avgRating : p.avgRating,
      }),
      bio: ov.bio !== undefined ? ov.bio : p.bio,
      playStyles: ov.playStyles !== undefined ? ov.playStyles : p.playStyles ?? [],
      cards: ov.cards !== undefined ? ov.cards : p.cards ?? [],
      attributes:
        ov.attributes === null
          ? undefined
          : ov.attributes !== undefined
          ? ov.attributes
          : p.attributes,
      avatarUrl:
        ov.avatarUrl === null
          ? undefined
          : ov.avatarUrl !== undefined
          ? ov.avatarUrl
          : p.avatarUrl,
    };
  });
}

export function applyClubOverrides(
  clubs: Club[],
  clubOverrides: Record<string, AdminClubOverride>
): Club[] {
  if (!clubOverrides || Object.keys(clubOverrides).length === 0) return clubs;
  return clubs.map((c) => {
    const ov = clubOverrides[c.id];
    if (!ov) return c;
    return {
      ...c,
      name: ov.name ?? c.name,
      shortName: ov.shortName ?? c.shortName,
      logoUrl:
        ov.logoUrl === null
          ? undefined
          : ov.logoUrl !== undefined
          ? ov.logoUrl
          : c.logoUrl,
      stadium: ov.stadium ?? c.stadium,
      division: ov.division ?? c.division,
      league: ov.division ?? c.league,
      primaryColor: ov.primaryColor ?? c.primaryColor,
      secondaryColor: ov.secondaryColor ?? c.secondaryColor,
      manager: ov.manager ?? c.manager,
      elo: ov.elo ?? c.elo,
      titles: ov.titles ?? c.titles,
    };
  });
}

function toLineupPlayer(r: MatchPlayerRating): MatchLineupPlayer {
  return {
    playerId: r.playerId,
    username: r.username,
    clubId: r.clubId,
    position: r.position ?? '',
    rating: r.rating,
    goals: r.goals ?? 0,
    assists: r.assists ?? 0,
    cleanSheets: r.cleanSheets ?? 0,
    isMotm: Boolean(r.isMotm),
    mention: Boolean(r.mention),
    yellowCards: r.yellowCards ?? 0,
    redCards: r.redCards ?? 0,
  };
}

export function getMatchLineups(match: Match): {
  home: MatchLineupPlayer[];
  away: MatchLineupPlayer[];
} {
  const home = match.homeLineup
    ? match.homeLineup
    : match.ratings.filter((r) => r.clubId === match.homeClubId).map(toLineupPlayer);
  const away = match.awayLineup
    ? match.awayLineup
    : match.ratings.filter((r) => r.clubId === match.awayClubId).map(toLineupPlayer);
  return { home, away };
}

export function computeTeamAverageRating(lineup: MatchLineupPlayer[]): number | null {
  const rated = lineup.filter(
    (p): p is MatchLineupPlayer & { rating: number } =>
      typeof p.rating === 'number' && Number.isFinite(p.rating)
  );
  if (rated.length === 0) return null;
  return Number((rated.reduce((s, p) => s + p.rating, 0) / rated.length).toFixed(2));
}

export interface PitchNodePosition {
  player: MatchLineupPlayer;
  xPercent: number;
  yPercent: number;
}

const POS_LINE_ORDER: Record<string, number> = {
  GK: 0,
  LB: 1,
  CB: 1,
  RB: 1,
  CDM: 2,
  CM: 2,
  CAM: 2,
  LW: 3,
  ST: 3,
  RW: 3,
};

function distributeY(count: number, idx: number): number {
  if (count <= 1) return 50;
  if (count === 2) return idx === 0 ? 33 : 67;
  if (count === 3) return [22, 50, 78][idx];
  if (count === 4) return [18, 39, 61, 82][idx];
  const pad = 16;
  return pad + (idx / (count - 1)) * (100 - pad * 2);
}

export function getPitchCoordinates(
  lineup: MatchLineupPlayer[],
  side: 'home' | 'away'
): PitchNodePosition[] {
  if (lineup.length === 0) return [];
  const items = lineup.slice(0, 11);

  const hasExplicitPositions = items.some((p) => Boolean(p.position));
  let columns: MatchLineupPlayer[][] = [];

  if (hasExplicitPositions) {
    const col0: MatchLineupPlayer[] = [];
    const col1: MatchLineupPlayer[] = [];
    const col2: MatchLineupPlayer[] = [];
    const col3: MatchLineupPlayer[] = [];
    const unpos: MatchLineupPlayer[] = [];
    for (const item of items) {
      const tier = item.position ? POS_LINE_ORDER[item.position] : undefined;
      if (tier === 0) col0.push(item);
      else if (tier === 1) col1.push(item);
      else if (tier === 2) col2.push(item);
      else if (tier === 3) col3.push(item);
      else unpos.push(item);
    }
    for (const u of unpos) {
      if (col1.length <= col2.length && col1.length <= col3.length) col1.push(u);
      else if (col2.length <= col3.length) col2.push(u);
      else col3.push(u);
    }
    columns = [col0, col1, col2, col3].filter((c) => c.length > 0);
  } else {
    const n = items.length;
    if (n === 1) {
      columns = [[items[0]]];
    } else if (n <= 3) {
      columns = [[items[0]], items.slice(1)];
    } else if (n <= 7) {
      const gk = [items[0]];
      const rest = items.slice(1);
      const midSplit = Math.ceil(rest.length / 2);
      columns = [gk, rest.slice(0, midSplit), rest.slice(midSplit)];
    } else {
      const gk = [items[0]];
      const rest = items.slice(1);
      const c1 = Math.ceil(rest.length * 0.35);
      const c2 = Math.ceil(rest.length * 0.7);
      columns = [gk, rest.slice(0, c1), rest.slice(c1, c2), rest.slice(c2)];
    }
  }

  const homeColsX =
    columns.length === 1
      ? [24]
      : columns.length === 2
      ? [14, 34]
      : columns.length === 3
      ? [11, 26, 41]
      : [8, 19, 32, 43];

  const out: PitchNodePosition[] = [];
  columns.forEach((col, cIdx) => {
    const baseHomeX = homeColsX[Math.min(cIdx, homeColsX.length - 1)];
    const xPercent = side === 'home' ? baseHomeX : 100 - baseHomeX;
    col.forEach((player, rIdx) => {
      out.push({
        player,
        xPercent,
        yPercent: distributeY(col.length, rIdx),
      });
    });
  });

  return out;
}

export function applyMatchOverrides(
  baseMatches: Match[],
  matchOverrides: Record<string, AdminMatchOverride>
): Match[] {
  return baseMatches.map((m) => {
    const ov = matchOverrides?.[m.id];
    const baseLineups = getMatchLineups(m);
    if (!ov) {
      return {
        ...m,
        homeLineup: baseLineups.home,
        awayLineup: baseLineups.away,
      };
    }

    const homeLineup = (ov.homeLineup ?? baseLineups.home).map((p) => ({
      ...p,
      clubId: m.homeClubId,
    }));
    const awayLineup = (ov.awayLineup ?? baseLineups.away).map((p) => ({
      ...p,
      clubId: m.awayClubId,
    }));

    const ratings: MatchPlayerRating[] = [...homeLineup, ...awayLineup].map((p) => ({
      playerId: p.playerId,
      username: p.username,
      clubId: p.clubId,
      position: p.position ?? '',
      rating: p.rating,
      goals: p.goals,
      assists: p.assists,
      cleanSheets: p.cleanSheets,
      isMotm: p.isMotm,
      mention: p.mention,
      yellowCards: p.yellowCards,
      redCards: p.redCards,
    }));

    const events: MatchEvent[] = [];
    for (const r of ratings) {
      if (r.goals > 0) {
        events.push({
          minute: 12 + ((events.length * 13) % 74),
          type: 'goal',
          playerId: r.playerId,
          playerName: r.username,
          clubId: r.clubId,
          detail: r.goals > 1 ? `${r.goals} goals` : 'Goal',
        });
      }
      if (r.assists > 0) {
        events.push({
          minute: 14 + ((events.length * 11) % 72),
          type: 'assist',
          playerId: r.playerId,
          playerName: r.username,
          clubId: r.clubId,
          detail: r.assists > 1 ? `${r.assists} assists` : 'Assist',
        });
      }
      if (r.isMotm) {
        events.push({
          minute: 90,
          type: 'motm',
          playerId: r.playerId,
          playerName: r.username,
          clubId: r.clubId,
          detail: 'Man of the Match',
        });
      }
    }

    return {
      ...m,
      status: ov.status ?? m.status,
      homeScore: ov.homeScore !== undefined ? ov.homeScore : m.homeScore,
      awayScore: ov.awayScore !== undefined ? ov.awayScore : m.awayScore,
      dateLabel: ov.dateLabel !== undefined ? ov.dateLabel : m.dateLabel,
      note: ov.note !== undefined ? ov.note : m.note,
      vodUrl: ov.vodUrl !== undefined ? ov.vodUrl : m.vodUrl,
      vodDuration: ov.vodDuration !== undefined ? ov.vodDuration : m.vodDuration,
      detailedStats: ov.detailedStats !== undefined ? ov.detailedStats : m.detailedStats,
      homeLineup,
      awayLineup,
      ratings,
      events,
    };
  });
}

interface PlayerMatchStatDelta {
  goals: number;
  assists: number;
  motms: number;
  cleanSheets: number;
  mentions: number;
  yellowCards: number;
  redCards: number;
}

function emptyStatDelta(): PlayerMatchStatDelta {
  return {
    goals: 0,
    assists: 0,
    motms: 0,
    cleanSheets: 0,
    mentions: 0,
    yellowCards: 0,
    redCards: 0,
  };
}

export function reconcileMatchesAndPlayers(
  basePlayers: Player[],
  clubs: Club[],
  baseMatches: Match[],
  matchOverrides: Record<string, AdminMatchOverride>,
  playerOverrides: Record<string, AdminPlayerOverride>
): { matches: Match[]; players: Player[] } {
  const mergedMatches = applyMatchOverrides(baseMatches, matchOverrides);

  const replacedBaseByPlayer = new Map<string, PlayerMatchStatDelta>();
  const overrideStatsByPlayer = new Map<string, PlayerMatchStatDelta>();
  const baseMatchAppearances = new Map<string, number>();

  for (const bm of baseMatches) {
    const ov = matchOverrides?.[bm.id];
    const isSyncedOverride = Boolean(ov && ov.syncPlayerStats !== false);
    const baseEntries = bm.ratings ?? [];
    for (const r of baseEntries) {
      baseMatchAppearances.set(r.playerId, (baseMatchAppearances.get(r.playerId) ?? 0) + 1);
      if (isSyncedOverride) {
        const cur = replacedBaseByPlayer.get(r.playerId) ?? emptyStatDelta();
        cur.goals += r.goals ?? 0;
        cur.assists += r.assists ?? 0;
        cur.motms += r.isMotm ? 1 : 0;
        cur.cleanSheets += r.cleanSheets ?? 0;
        cur.mentions += r.mention ? 1 : 0;
        cur.yellowCards += r.yellowCards ?? 0;
        cur.redCards += r.redCards ?? 0;
        replacedBaseByPlayer.set(r.playerId, cur);
      }
    }
  }

  interface MergedApp {
    match: Match;
    entry: MatchLineupPlayer;
    isHome: boolean;
  }

  const mergedAppsByPlayer = new Map<string, MergedApp[]>();
  for (const mm of mergedMatches) {
    const ov = matchOverrides?.[mm.id];
    const isSyncedOverride = Boolean(ov && ov.syncPlayerStats !== false);
    const { home, away } = getMatchLineups(mm);
    const allEntries: Array<{ entry: MatchLineupPlayer; isHome: boolean }> = [
      ...home.map((entry) => ({ entry, isHome: true })),
      ...away.map((entry) => ({ entry, isHome: false })),
    ];
    for (const item of allEntries) {
      const list = mergedAppsByPlayer.get(item.entry.playerId) ?? [];
      list.push({ match: mm, entry: item.entry, isHome: item.isHome });
      mergedAppsByPlayer.set(item.entry.playerId, list);

      if (isSyncedOverride) {
        const cur = overrideStatsByPlayer.get(item.entry.playerId) ?? emptyStatDelta();
        cur.goals += item.entry.goals ?? 0;
        cur.assists += item.entry.assists ?? 0;
        cur.motms += item.entry.isMotm ? 1 : 0;
        cur.cleanSheets += item.entry.cleanSheets ?? 0;
        cur.mentions += item.entry.mention ? 1 : 0;
        cur.yellowCards += item.entry.yellowCards ?? 0;
        cur.redCards += item.entry.redCards ?? 0;
        overrideStatsByPlayer.set(item.entry.playerId, cur);
      }
    }
  }

  const adjustedPlayers = basePlayers.map((p) => {
    const rep = replacedBaseByPlayer.get(p.id) ?? emptyStatDelta();
    const add = overrideStatsByPlayer.get(p.id) ?? emptyStatDelta();

    const goals = Math.max(0, p.goals - rep.goals + add.goals);
    const assists = Math.max(0, p.assists - rep.assists + add.assists);
    const motms = Math.max(0, p.motms - rep.motms + add.motms);
    const cleanSheets = Math.max(0, p.cleanSheets - rep.cleanSheets + add.cleanSheets);
    const mentions = Math.max(0, p.mentions - rep.mentions + add.mentions);
    const yellowCards = Math.max(0, p.yellowCards - rep.yellowCards + add.yellowCards);
    const redCards = Math.max(0, p.redCards - rep.redCards + add.redCards);

    const apps = mergedAppsByPlayer.get(p.id) ?? [];
    const baseMatchedCount = baseMatchAppearances.get(p.id) ?? 0;
    const baseUnmatchedCount = Math.max(0, p.matchesPlayed - baseMatchedCount);
    const matchesPlayed = apps.length + baseUnmatchedCount;

    const ratedValues: number[] = [];
    for (const a of apps) {
      if (typeof a.entry.rating === 'number' && Number.isFinite(a.entry.rating)) {
        ratedValues.push(a.entry.rating);
      }
    }
    if (baseUnmatchedCount > 0 && typeof p.avgRating === 'number' && Number.isFinite(p.avgRating)) {
      ratedValues.push(p.avgRating);
    }

    const avgRating =
      matchesPlayed > 0 && ratedValues.length > 0
        ? Number((ratedValues.reduce((s, v) => s + v, 0) / ratedValues.length).toFixed(2))
        : null;

    let wins = 0;
    for (const a of apps) {
      if (a.match.status === 'FT') {
        const won = a.isHome
          ? a.match.homeScore > a.match.awayScore
          : a.match.awayScore > a.match.homeScore;
        if (won) wins += 1;
      }
    }
    if (baseUnmatchedCount > 0 && p.wins > 0) {
      wins += Math.min(baseUnmatchedCount, p.wins);
    }
    const winRate = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;

    return {
      ...p,
      goals,
      assists,
      motms,
      cleanSheets,
      mentions,
      yellowCards,
      redCards,
      matchesPlayed,
      wins,
      winRate,
      avgRating,
      prsScore: computePrsScore(ratedValues),
    };
  });

  return {
    matches: mergedMatches,
    players: applyPlayerOverrides(adjustedPlayers, clubs, playerOverrides),
  };
}

