import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { BEST_XIS, ROFI_CLUB_BUDGET_CAP } from '../data/prsData';
import {
  AdminPlayerOverride,
  CardTheme,
  Club,
  Match,
  Player,
  Position,
  ProfileComment,
} from '../types/prs';
import {
  computeClubH2H,
  formatUsd,
  getClassBadgeStyle,
  getClassTextColor,
  getMatchLineups,
  getRatingTone,
  isGoalkeeper,
  PlayerSortKey,
  rankPlayers,
  validateSquadBudget,
} from '../utils/prsLogic';
import { ClubCrest, CompetitionLogo, PlayerAvatar } from './VisualBadges';
import { EditorTab, PlayerAdminEditor } from './PlayerAdminEditor';
import { AttributeArcGauge } from './PlayerAttributesCard';
import { PlayStyleDiamond, getPlayStyleDescription } from './PlayStyleIcon';
import {
  getAttributeGroups,
  getAttributeTone,
  getCardStatLabels,
  resolvePlayerAttributes,
} from '../utils/playerAttributes';

interface PlayersViewProps {
  mode: 'all' | 'live' | 'top50' | 'stats' | 'records';
  players: Player[];
  clubs: Club[];
  navigate: (route: string) => void;
  onSyncSheet?: () => void;
  isSyncing?: boolean;
  sheetLastUpdate?: string;
}

const ROFI_CLASSES = ['X', 'S+', 'S', 'S-', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D'] as const;

export const PlayersView: React.FC<PlayersViewProps> = ({
  mode,
  players,
  clubs,
  navigate,
  onSyncSheet,
  isSyncing = false,
  sheetLastUpdate,
}) => {
  const [query, setQuery] = useState('');
  const [division, setDivision] = useState<string>('ALL');
  const [playerClass, setPlayerClass] = useState<string>('ALL');
  const [showAll, setShowAll] = useState(false);
  const [sortBy, setSortBy] = useState<PlayerSortKey>(
    mode === 'stats' ? 'goals' : mode === 'top50' ? 'ovr' : 'ovr'
  );

  const rankedAll = rankPlayers(players, sortBy, {
    query,
    division,
    playerClass,
  });
  const limit = mode === 'top50' ? 50 : showAll ? rankedAll.length : 100;
  const ranked = rankedAll.slice(0, limit);

  const heading =
    mode === 'live'
      ? 'S11 Live Player Ranking'
      : mode === 'top50'
      ? 'Top 50 Playersheet Rankings'
      : mode === 'stats'
      ? 'Season 11 Stat Leaders'
      : mode === 'records'
      ? 'Season 11 Leaders & Peaks'
      : 'All ROFI Players';

  const topScorer = rankPlayers(players, 'goals')[0];
  const topAssister = rankPlayers(players, 'assists')[0];
  const topKeeper = rankPlayers(players, 'cleanSheets')[0];
  const topOvr = rankPlayers(players, 'ovr')[0];

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 · {players.length} Players Indexed
            {sheetLastUpdate ? ` · Sheet: ${sheetLastUpdate}` : ''}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            {heading}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search player, club or ID..."
              aria-label="Search player or club"
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
            />
          </div>
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            aria-label="Filter by division"
            className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
          >
            <option value="ALL">All Divisions</option>
            <option value="Division 1">Division 1</option>
            <option value="Division 2">Division 2</option>
            <option value="Division 3">Division 3</option>
            <option value="Free Agent">Free Agents</option>
          </select>
          <select
            value={playerClass}
            onChange={(e) => setPlayerClass(e.target.value)}
            aria-label="Filter by class"
            className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
          >
            <option value="ALL">All Classes</option>
            {ROFI_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                Class {cls}
              </option>
            ))}
          </select>
          {onSyncSheet && (
            <button
              type="button"
              onClick={onSyncSheet}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131316] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-zinc-200 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Sheet'}</span>
            </button>
          )}
        </div>
      </div>

      {mode === 'records' && topScorer && topAssister && topKeeper && topOvr && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Top Scorer (S11)', player: topScorer, stat: `${topScorer.goals} Goals` },
            { label: 'Top Assister (S11)', player: topAssister, stat: `${topAssister.assists} Assists` },
            { label: 'Top Clean Sheets', player: topKeeper, stat: `${topKeeper.cleanSheets} CS` },
            { label: 'Highest OVR (Playersheet)', player: topOvr, stat: `${topOvr.ovr} · Class ${topOvr.playerClass}` },
          ].map((rec) => (
            <button
              key={rec.label}
              type="button"
              onClick={() => navigate(`/player/${rec.player.id}`)}
              className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/25 p-4 text-left space-y-3 cursor-pointer"
            >
              <div className="text-[11px] font-bold text-zinc-300 uppercase">{rec.label}</div>
              <div className="flex items-center gap-3">
                <PlayerAvatar player={rec.player} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{rec.player.username}</div>
                  <div className="text-xs text-zinc-400 truncate inline-flex items-center gap-1.5 max-w-full">
                    {rec.player.clubId !== 'free-agent' && (
                      <ClubCrest clubs={clubs} clubName={rec.player.clubName} size="xs" />
                    )}
                    <span className="truncate">{rec.player.clubName}</span>
                  </div>
                </div>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">{rec.stat}</div>
            </button>
          ))}
        </div>
      )}

      {/* Sort Bar */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
        {(
          [
            { key: 'ovr', label: 'Class / OVR' },
            { key: 'prsScore', label: 'ROFI Score' },
            { key: 'wage', label: 'Wage' },
            { key: 'goals', label: 'Goals' },
            { key: 'assists', label: 'Assists' },
            { key: 'motms', label: 'MOTM' },
            { key: 'mentions', label: 'Mentions' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSortBy(item.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sortBy === item.key
                ? 'bg-white text-[#09090B]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Players Table */}
      <div className="rounded-xl bg-[#131316] border border-white/[0.08] overflow-hidden">
        {ranked.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">
            No players matched your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D0D0F] text-zinc-400 uppercase tracking-wider text-[11px] border-b border-white/[0.08]">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 w-16 font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('ovr')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      CLASS
                    </button>
                  </th>
                  <th className="py-3.5 px-3 font-semibold">PLAYER</th>
                  <th className="py-3.5 px-3 font-semibold">TEAM</th>
                  <th className="py-3.5 px-3 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('wage')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      WAGE
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('goals')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      GOALS
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('assists')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      ASSISTS
                    </button>
                  </th>
                  <th className="py-3.5 px-3 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('motms')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      MOTM
                    </button>
                  </th>
                  <th className="py-3.5 pl-3 pr-5 text-right font-semibold">
                    <button
                      type="button"
                      onClick={() => setSortBy('mentions')}
                      className="hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      MENTIONS
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {ranked.map((p) => {
                  const hasClub = Boolean(p.clubId && p.clubId !== 'free-agent' && clubs.some((c) => c.id === p.clubId));
                  return (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/player/${p.id}`)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-4 pr-3">
                        <span
                          title={`Class ${p.playerClass} · ${p.ovr} OVR`}
                          className={`w-7 h-7 rounded-lg inline-flex items-center justify-center font-extrabold text-[11px] leading-none tracking-tight select-none ${getClassBadgeStyle(
                            p.playerClass
                          )}`}
                        >
                          {p.playerClass}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar player={p} size="sm" />
                          <span className="font-bold text-white hover:underline whitespace-nowrap">
                            {p.username}
                          </span>
                          {isGoalkeeper(p) && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-400/40 text-teal-300 text-[10px] font-extrabold leading-none shrink-0">
                              GK
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {hasClub ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/club/${p.clubId}`);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-zinc-200 hover:text-white hover:underline whitespace-nowrap cursor-pointer"
                          >
                            <ClubCrest clubs={clubs} clubName={p.clubName} size="xs" />
                            <span>{p.clubName}</span>
                          </button>
                        ) : (
                          <span className="text-xs font-medium uppercase tracking-wide text-zinc-400 whitespace-nowrap">
                            {p.clubName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-emerald-400 whitespace-nowrap">
                        {p.wage > 0 ? formatUsd(p.wage) : 'N/A'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-medium text-zinc-200">
                        {p.goals}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-medium text-zinc-200">
                        {p.assists}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-medium text-zinc-200">
                        {p.motms}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right font-mono-num font-medium text-zinc-200">
                        {p.mentions}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {mode !== 'top50' && rankedAll.length > 100 && !showAll && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="px-4 py-2 rounded-lg bg-[#131316] border border-white/10 text-xs font-semibold text-zinc-200 hover:border-white/25 cursor-pointer"
          >
            Show all {rankedAll.length} matching players
          </button>
        </div>
      )}
    </div>
  );
};

function getCardThemeStyle(edition: CardTheme): { wrapper: string; accent: string } {
  switch (edition) {
    case 'totw':
      return {
        wrapper:
          'border-[#FBBF24]/55 bg-gradient-to-b from-[#2B2418] via-[#1B1815] to-[#11100E] hover:border-[#FBBF24]',
        accent: 'text-[#FBBF24]',
      };
    case 'class_x':
      return {
        wrapper:
          'border-[#8B7BFF]/55 bg-gradient-to-b from-[#2C2352] via-[#1C1936] to-[#121022] hover:border-[#8B7BFF]',
        accent: 'text-[#C4B5FD]',
      };
    case 'tots':
      return {
        wrapper:
          'border-[#38BDF8]/55 bg-gradient-to-b from-[#172B4D] via-[#12203A] to-[#0D1628] hover:border-[#38BDF8]',
        accent: 'text-[#7DD3FC]',
      };
    case 'icon':
      return {
        wrapper:
          'border-[#E5E7EB]/55 bg-gradient-to-b from-[#3A3832] via-[#262522] to-[#191816] hover:border-white',
        accent: 'text-[#FDE68A]',
      };
    case 'fut_blue':
      return {
        wrapper:
          'border-sky-400/55 bg-gradient-to-b from-[#1E293B] via-[#151E2E] to-[#0E1420] hover:border-sky-400',
        accent: 'text-sky-300',
      };
    default:
      return {
        wrapper:
          'border-[#F59E0B]/45 bg-gradient-to-b from-[#3A311A] via-[#241E14] to-[#17140E] hover:border-[#F59E0B]',
        accent: 'text-[#FCD34D]',
      };
  }
}

export const PlayerProfileView: React.FC<{
  playerId: string;
  players: Player[];
  clubs: Club[];
  matches: Match[];
  comments: ProfileComment[];
  followedIds: string[];
  onToggleFollow: (id: string) => void;
  onAddComment: (playerId: string, text: string) => void;
  navigate: (route: string) => void;
  isAdmin?: boolean;
  onSaveOverride?: (playerId: string, override: AdminPlayerOverride) => Promise<void>;
  onUploadImage?: (dataUrl: string) => Promise<string>;
}> = ({
  playerId,
  players,
  clubs,
  matches,
  comments,
  followedIds,
  onToggleFollow,
  onAddComment,
  navigate,
  isAdmin = false,
  onSaveOverride,
  onUploadImage,
}) => {
  const [commentText, setCommentText] = useState('');
  const [activeTab, setActiveTab] = useState<'bio' | 'details' | 'attributes' | 'traits'>(
    'attributes'
  );
  const [radarMode, setRadarMode] = useState<'Attacking' | 'Balanced' | 'Overall'>('Attacking');
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTab>('attributes');
  const [togglingGk, setTogglingGk] = useState(false);

  const player = players.find((p) => p.id === playerId);

  if (!player) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold text-white">Player not found</h1>
        <button
          type="button"
          onClick={() => navigate('/players')}
          className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
        >
          Back to Players
        </button>
      </div>
    );
  }

  const club = clubs.find((c) => c.id === player.clubId);
  const isFollowing = followedIds.includes(player.id);
  const followerCount = (isFollowing ? 1 : 0) + (player.ovr >= 88 ? 14 : player.goals > 0 ? 7 : 3);
  const playerComments = comments.filter((c) => c.playerId === player.id);

  // Recorded Season 11 appearances & club schedule
  const recentPlayedMatches = matches.filter((m) => {
    const { home, away } = getMatchLineups(m);
    return [...home, ...away].some((r) => r.playerId === player.id);
  });
  const clubFixtures = matches.filter(
    (m) => m.homeClubId === player.clubId || m.awayClubId === player.clubId
  );

  let wins = 0;
  let draws = 0;
  let losses = 0;
  if (recentPlayedMatches.length > 0) {
    for (const m of recentPlayedMatches) {
      if (m.status !== 'FT') continue;
      const { home, away } = getMatchLineups(m);
      const isHome = home.some((r) => r.playerId === player.id);
      const isAway = away.some((r) => r.playerId === player.id);
      if (!isHome && !isAway) continue;
      const myScore = isHome ? m.homeScore : m.awayScore;
      const oppScore = isHome ? m.awayScore : m.homeScore;
      if (myScore > oppScore) wins += 1;
      else if (myScore === oppScore) draws += 1;
      else losses += 1;
    }
  } else if (player.matchesPlayed > 0) {
    wins = player.wins;
    losses = Math.max(0, player.matchesPlayed - wins);
  }

  const gamesCount = Math.max(player.matchesPlayed, recentPlayedMatches.length);
  const gaTotal = player.goals + player.assists;
  const goalsPerGame = (player.goals / Math.max(1, gamesCount)).toFixed(2);
  const assistsPerGame = (player.assists / Math.max(1, gamesCount)).toFixed(2);

  const playStyles = player.playStyles ?? [];
  const customCards = player.cards ?? [];
  const activeCustomCard = customCards[0];

  const resolvedAttrs = resolvePlayerAttributes(player);
  const displayPos =
    (resolvedAttrs.posLocked ? resolvedAttrs.effectivePosition : null) ??
    activeCustomCard?.positionLabel ??
    resolvedAttrs.effectivePosition ??
    'FLEX';

  // Division averages for Radar Chart (Bio tab)
  const peerPool =
    player.division && player.division !== 'Free Agent'
      ? players.filter((p) => p.division === player.division)
      : players;
  const safePool = peerPool.length > 0 ? peerPool : players;
  const avgGoals = safePool.reduce((s, p) => s + p.goals, 0) / safePool.length;
  const avgAssists = safePool.reduce((s, p) => s + p.assists, 0) / safePool.length;
  const avgGA = safePool.reduce((s, p) => s + p.goals + p.assists, 0) / safePool.length;
  const avgMotm = safePool.reduce((s, p) => s + p.motms, 0) / safePool.length;
  const avgMentions = safePool.reduce((s, p) => s + p.mentions, 0) / safePool.length;
  const avgOvr = safePool.reduce((s, p) => s + p.ovr, 0) / safePool.length;

  const radarAxes: Array<{
    label: string;
    pVal: number;
    aVal: number;
    max: number;
    fmt: (v: number) => string;
    pFmt?: (v: number) => string;
  }> =
    radarMode === 'Attacking'
      ? [
          { label: 'Goals', pVal: player.goals, aVal: avgGoals, max: Math.max(5, player.goals, avgGoals * 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'Assists', pVal: player.assists, aVal: avgAssists, max: Math.max(4, player.assists, avgAssists * 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'G+A', pVal: gaTotal, aVal: avgGA, max: Math.max(7, gaTotal, avgGA * 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'MOTM', pVal: player.motms, aVal: avgMotm, max: Math.max(2, player.motms, avgMotm * 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'Mentions', pVal: player.mentions, aVal: avgMentions, max: Math.max(2, player.mentions, avgMentions * 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'OVR', pVal: player.ovr, aVal: avgOvr, max: 100, fmt: (v: number) => Math.round(v).toString() },
        ]
      : radarMode === 'Balanced'
      ? [
          { label: 'OVR', pVal: player.ovr, aVal: avgOvr, max: 100, fmt: (v: number) => Math.round(v).toString() },
          { label: 'Clean Sheets', pVal: player.cleanSheets, aVal: 0.4, max: Math.max(2, player.cleanSheets, 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'MOTM', pVal: player.motms, aVal: avgMotm, max: Math.max(2, player.motms, 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'Win %', pVal: player.winRate, aVal: 45, max: 100, fmt: (v: number) => `${Math.round(v)}%` },
          { label: 'Mentions', pVal: player.mentions, aVal: avgMentions, max: Math.max(2, player.mentions, 2), fmt: (v: number) => v.toFixed(1) },
          { label: 'G+A', pVal: gaTotal, aVal: avgGA, max: Math.max(7, gaTotal, 4), fmt: (v: number) => v.toFixed(1) },
        ]
      : [
          {
            label: 'ROFI Score',
            pVal: player.avgRating ?? 0,
            aVal: 7.0,
            max: 10,
            fmt: (v: number) => v.toFixed(1),
            pFmt: (v: number) => (player.avgRating === null ? '—' : v.toFixed(2)),
          },
          { label: 'OVR', pVal: player.ovr, aVal: avgOvr, max: 100, fmt: (v: number) => Math.round(v).toString() },
          { label: 'Goals', pVal: player.goals, aVal: avgGoals, max: Math.max(5, player.goals, 4), fmt: (v: number) => v.toFixed(1) },
          { label: 'Assists', pVal: player.assists, aVal: avgAssists, max: Math.max(4, player.assists, 4), fmt: (v: number) => v.toFixed(1) },
          { label: 'Wage ($k)', pVal: Math.round(player.wage / 1000), aVal: 190, max: 600, fmt: (v: number) => `$${Math.round(v)}k` },
          {
            label: 'Rating',
            pVal: player.avgRating ?? 0,
            aVal: 7.4,
            max: 10,
            fmt: (v: number) => v.toFixed(1),
            pFmt: (v: number) => (player.avgRating === null ? '—' : v.toFixed(1)),
          },
        ];

  const cx = 115;
  const cy = 105;
  const radius = 72;
  const toPoint = (idx: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / radarAxes.length;
    const clamped = Math.max(0.14, Math.min(1, ratio));
    return [cx + Math.cos(angle) * radius * clamped, cy + Math.sin(angle) * radius * clamped];
  };
  const playerPolygon = radarAxes.map((ax, i) => toPoint(i, ax.pVal / ax.max).join(',')).join(' ');
  const avgPolygon = radarAxes.map((ax, i) => toPoint(i, ax.aVal / ax.max).join(',')).join(' ');

  const formNodes = recentPlayedMatches.slice(0, 8).map((m) => {
    const { home, away } = getMatchLineups(m);
    const isHome = home.some((r) => r.playerId === player.id);
    const pr = (isHome ? home : away).find((r) => r.playerId === player.id);
    const oppId = isHome ? m.awayClubId : m.homeClubId;
    const oppClub = clubs.find((c) => c.id === oppId);
    const won = isHome ? m.homeScore > m.awayScore : m.awayScore > m.homeScore;
    const drew = m.homeScore === m.awayScore;
    return {
      matchId: m.id,
      rating: pr?.rating ?? null,
      result: m.status === 'FT' ? (won ? 'W' : drew ? 'D' : 'L') : '—',
      oppClub,
      oppName: isHome ? m.awayClubName : m.homeClubName,
      label: `GW${m.gameweek ?? 1}`,
    };
  });
  const ratedSparkNodes = formNodes
    .map((n, idx) => ({ ...n, idx }))
    .filter((n): n is typeof n & { rating: number } => typeof n.rating === 'number' && Number.isFinite(n.rating));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(player.id, commentText.trim());
    setCommentText('');
  };

  const openEditor = (tab: EditorTab) => {
    setEditorTab(tab);
    setEditorOpen(true);
  };

  const handleDeletePlayStyle = async (psId: string) => {
    if (!isAdmin || !onSaveOverride) return;
    await onSaveOverride(player.id, {
      playStyles: playStyles.filter((ps) => ps.id !== psId),
    });
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!isAdmin || !onSaveOverride) return;
    await onSaveOverride(player.id, {
      cards: customCards.filter((c) => c.id !== cardId),
    });
  };

  const isGk = isGoalkeeper(player);
  const activeAttrGroups = getAttributeGroups(isGk);

  const handleSetGkMode = async (targetGk: boolean) => {
    if (!isAdmin || !onSaveOverride || togglingGk || targetGk === isGk) return;
    setTogglingGk(true);
    try {
      await onSaveOverride(player.id, {
        position: targetGk ? 'GK' : '',
        posLock: targetGk ? 'GK' : 'NONE',
      });
    } finally {
      setTogglingGk(false);
    }
  };

  const rofiBarPct =
    player.avgRating !== null ? Math.max(8, Math.min(100, (player.prsScore / 10) * 100)) : 0;
  const ovrBarPct = Math.max(8, Math.min(100, (player.ovr / 99) * 100));

  const TABS: Array<{ id: 'bio' | 'details' | 'attributes' | 'traits'; label: string }> = [
    { id: 'bio', label: 'PLAYER BIO' },
    { id: 'details', label: 'PLAYER DETAILS' },
    { id: 'attributes', label: 'ATTRIBUTE DETAILS' },
    {
      id: 'traits',
      label:
        playStyles.length > 0 || customCards.length > 0
          ? `PLAYER TRAITS (${playStyles.length + customCards.length})`
          : 'PLAYER TRAITS',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Slim Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/players')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All players</span>
          </button>
          <span className="text-zinc-700">/</span>
          <span className="text-xs font-semibold text-zinc-200 truncate">{player.username}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline text-xs text-zinc-400 mr-1">
            <strong className="text-white">{followerCount}</strong> followers
          </span>
          <button
            type="button"
            onClick={() => onToggleFollow(player.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              isFollowing
                ? 'bg-[#18181B] text-white border border-white/15 hover:bg-[#27272A]'
                : 'bg-white hover:bg-zinc-200 text-[#09090B]'
            }`}
          >
            {isFollowing ? <Check className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
            <span>{isFollowing ? 'Following' : 'Follow'}</span>
          </button>
          {isAdmin && onSaveOverride && (
            <div
              className="inline-flex items-center rounded-lg bg-[#18181B] border border-white/15 p-0.5 shrink-0"
              role="group"
              aria-label="Switch between Outfield Player and Goalkeeper"
              title="Switch publicly between Outfield Player stats and Goalkeeper (GK) stats"
            >
              <button
                type="button"
                disabled={togglingGk}
                onClick={() => handleSetGkMode(false)}
                className={`px-2.5 py-1 rounded-md text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60 ${
                  !isGk
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Player
              </button>
              <button
                type="button"
                disabled={togglingGk}
                onClick={() => handleSetGkMode(true)}
                className={`px-2.5 py-1 rounded-md text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60 ${
                  isGk
                    ? 'bg-teal-400 text-[#09090B]'
                    : 'text-zinc-400 hover:text-teal-200'
                }`}
              >
                {togglingGk && !isGk ? '...' : 'GK'}
              </button>
            </div>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() =>
                openEditor(activeTab === 'traits' ? 'playstyles' : activeTab === 'attributes' ? 'attributes' : 'profile')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/40 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Player</span>
            </button>
          )}
        </div>
      </div>

      {/* FIFA / EA FC Player Attributes Shell */}
      <div className="space-y-0">
        {/* Glued Top Tab Bar */}
        <div className="flex items-stretch overflow-x-auto no-scrollbar max-w-full">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative px-5 sm:px-8 py-2.5 font-display text-xs sm:text-[13px] font-bold tracking-[0.08em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer border-r border-white/[0.06] ${
                  active
                    ? 'bg-[#18181B] text-white'
                    : 'bg-[#111114] text-zinc-400 hover:text-zinc-200 hover:bg-[#16161A]'
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white" />
                )}
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Split Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)] rounded-b-xl rounded-tr-xl overflow-hidden border border-white/[0.08] shadow-2xl">
          {/* LEFT SIDEBAR: Player Name + Shield Card + Edition */}
          <aside className="relative bg-[#131316] border-b lg:border-b-0 lg:border-r border-white/[0.08] px-6 py-7 flex flex-col items-center justify-between gap-5 overflow-hidden">
            {/* Subtle diagonal texture like classic attributes screen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(120deg, #FFFFFF 0px, #FFFFFF 12px, transparent 12px, transparent 40px)',
              }}
            />

            <div className="relative z-10 text-center w-full space-y-1">
              <h1 className="font-display text-2xl sm:text-[26px] font-extrabold tracking-[0.04em] text-white uppercase truncate">
                {player.username}
              </h1>
              {club ? (
                <button
                  type="button"
                  onClick={() => navigate(`/club/${player.clubId}`)}
                  className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer"
                >
                  <ClubCrest club={club} clubName={player.clubName} size="xs" />
                  <span className="truncate">{player.clubName}</span>
                </button>
              ) : (
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  FREE AGENT
                </div>
              )}
            </div>

            <div className="relative z-10 flex flex-col items-center gap-4">
              <PlayerAvatar
                player={player}
                shape="rounded"
                sizeClass="w-44 h-44 border border-white/15 ring-4 ring-white/[0.04] shadow-2xl bg-[#18181B]"
              />
            </div>

            <div className="relative z-10 text-center space-y-2.5 w-full">
              <div className="flex items-center justify-center gap-3">
                <div className="font-display text-3xl font-black text-white tabular-nums leading-none">
                  {player.ovr}
                  <span className="ml-1 text-[10px] font-bold tracking-widest text-zinc-400 uppercase align-middle">
                    OVR
                  </span>
                </div>
                <span className="h-5 w-px bg-white/15" />
                <div className="flex flex-col items-start">
                  <div
                    className={`font-display text-sm font-extrabold tracking-[0.08em] uppercase leading-tight ${
                      isGk ? 'text-teal-300' : 'text-zinc-200'
                    }`}
                  >
                    {displayPos}
                  </div>
                  {resolvedAttrs.posLocked && (
                    <div className="text-[9px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                      POS-LOCK
                    </div>
                  )}
                </div>
              </div>
              <div className={`font-display text-xs font-extrabold tracking-[0.14em] uppercase ${getClassTextColor(player.playerClass || 'X')}`}>
                CLASS {player.playerClass || 'X'}
              </div>
              <div className="inline-flex items-center gap-2 font-mono-num text-xs font-bold text-zinc-400 pt-0.5">
                <span className="text-emerald-400">{wins}W</span>
                <span>·</span>
                <span className="text-zinc-200">{draws}D</span>
                <span>·</span>
                <span className="text-rose-400">{losses}L</span>
              </div>
              {playStyles.length > 0 && (
                <div className="pt-2.5 flex flex-wrap items-center justify-center gap-2">
                  {playStyles.map((ps) => (
                    <button
                      key={ps.id}
                      type="button"
                      onClick={() => setActiveTab('traits')}
                      className="cursor-pointer focus:outline-none"
                      aria-label={`View PlayStyle ${ps.name}`}
                    >
                      <PlayStyleDiamond
                        name={ps.name}
                        tier={ps.tier}
                        category={ps.category}
                        size="sm"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* RIGHT MAIN PANEL */}
          <section className="bg-[#0B0B0E] flex flex-col min-w-0">
            {/* Top Status Strip (mirroring Team Chemistry | Player Chemistry | Chemistry Style) */}
            <div className="px-6 sm:px-7 py-4 border-b border-white/[0.08] bg-[#0F0F13] grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-7 items-center">
              <div className="flex items-center gap-3 min-w-0">
                <div className="text-[10px] font-bold leading-tight text-zinc-400 uppercase tracking-wider w-14 shrink-0">
                  ROFI
                  <br />
                  Score
                </div>
                <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{ width: `${rofiBarPct}%` }}
                  />
                </div>
                <span className="font-display text-lg font-extrabold text-white tabular-nums shrink-0">
                  {player.avgRating !== null ? player.prsScore.toFixed(2) : '—'}
                </span>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div className="text-[10px] font-bold leading-tight text-zinc-400 uppercase tracking-wider w-14 shrink-0">
                  OVR
                  <br />
                  Rating
                </div>
                <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${ovrBarPct}%` }}
                  />
                </div>
                <span className="font-display text-lg font-extrabold text-white tabular-nums shrink-0">
                  {player.ovr}
                </span>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 min-w-0">
                <div className="text-[10px] font-bold leading-tight text-zinc-400 uppercase tracking-wider text-left sm:text-right">
                  Division
                  <br />
                  &amp; Role
                </div>
                <div className="text-right min-w-0">
                  <div className="font-display text-sm font-extrabold text-white uppercase tracking-wide truncate">
                    {player.role}
                  </div>
                  <div className="text-[10px] font-semibold text-zinc-400 uppercase truncate">
                    {player.division}
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 1: ATTRIBUTE DETAILS (FIFA 6-COLUMN GAUGES + BARS) */}
            {activeTab === 'attributes' && (
              <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-8">
                  {activeAttrGroups.map((group) => {
                    const catValue = resolvedAttrs.categories[group.key];
                    return (
                      <div key={group.key} className="space-y-4 min-w-0">
                        <AttributeArcGauge title={group.title} value={catValue} />

                        <div className="space-y-3">
                          {group.fields.map((field) => {
                            const val = resolvedAttrs.values[field.key];
                            const tone = getAttributeTone(val);
                            return (
                              <div key={field.key} className="space-y-1">
                                <div className="flex items-baseline justify-between gap-1 text-[11px]">
                                  <span className="text-zinc-300 font-medium truncate">
                                    {field.label}
                                  </span>
                                  <span className="font-mono-num font-bold text-white shrink-0">
                                    {val}
                                  </span>
                                </div>
                                <div className="h-[5px] rounded-full bg-white/15 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${tone.barClass}`}
                                    style={{ width: `${Math.max(4, Math.min(100, val))}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Attribute Source & Quick Actions */}
                <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-400">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      {isGk && (
                        <strong className="text-teal-300 font-bold mr-1.5">
                          GK Stats (DIV · HAN · KIC · REF · SPE · POS) ·
                        </strong>
                      )}
                      {resolvedAttrs.source === 'manual'
                        ? 'Admin-verified custom attributes'
                        : resolvedAttrs.source === 'card'
                        ? `Anchored to ${activeCustomCard?.title ?? 'custom card'} stats`
                        : resolvedAttrs.source === 'poslock'
                        ? `Auto-calibrated from ${player.ovr} OVR & ${resolvedAttrs.effectivePosition} ${resolvedAttrs.posLocked ? 'Pos-Lock' : 'position'}`
                        : `Based on ${player.ovr} OVR (no Pos-Lock set)`}
                    </span>
                    <span className="text-zinc-600">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                      <span>70+</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#EAB308]" />
                      <span>50–69</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                      <span>&lt;50</span>
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      {onSaveOverride && (
                        <button
                          type="button"
                          disabled={togglingGk}
                          onClick={() => handleSetGkMode(!isGk)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-semibold cursor-pointer disabled:opacity-60 border ${
                            isGk
                              ? 'bg-white/10 hover:bg-white/20 text-zinc-200 border-white/15'
                              : 'bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 border-teal-400/40'
                          }`}
                        >
                          <span>{togglingGk ? 'Saving...' : isGk ? 'Switch to Outfield' : 'Switch to GK Stats'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditor('attributes')}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit Attributes</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PLAYER BIO */}
            {activeTab === 'bio' && (
              <div className="flex-1 p-6 sm:p-7 space-y-6">
                <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 space-y-3">
                  <div className="text-[11px] font-bold tracking-[0.1em] text-zinc-400 uppercase">
                    Player Biography
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">
                    {player.bio ||
                      `ROFI26 Season 11 ${player.role.toLowerCase()} competing in ${player.division}.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px]">
                    <span className={`px-2.5 py-1 rounded-md font-extrabold ${getClassBadgeStyle(player.playerClass)}`}>
                      Class {player.playerClass}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#0D0D0F] border border-white/10 text-zinc-200 font-semibold">
                      {player.posLock === 'NONE' ? 'FLEX POS' : player.posLock}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#0D0D0F] border border-white/10 text-zinc-200 font-semibold">
                      {player.eligibility}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-[#0D0D0F] border border-white/10 text-emerald-400 font-mono-num font-bold">
                      {player.wage > 0 ? formatUsd(player.wage) : 'Free Agent'}
                    </span>
                  </div>
                </div>

                {/* Season KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Goals', val: player.goals, color: 'text-amber-400' },
                    { label: 'Assists', val: player.assists, color: 'text-white' },
                    {
                      label: 'Avg Rating',
                      val: player.avgRating !== null ? player.avgRating.toFixed(2) : '—',
                      color: player.avgRating !== null ? 'text-emerald-400' : 'text-zinc-500',
                    },
                    { label: 'Clean Sheets', val: player.cleanSheets, color: 'text-white' },
                    { label: 'MOTM', val: player.motms, color: 'text-white' },
                    { label: 'Mentions', val: player.mentions, color: 'text-white' },
                    { label: 'G+A', val: gaTotal, color: 'text-amber-400' },
                    { label: 'Win Rate', val: `${player.winRate}%`, color: 'text-emerald-400' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-[#131316] border border-white/[0.08] p-4 space-y-1"
                    >
                      <div className={`font-mono-num text-2xl font-extrabold ${item.color}`}>
                        {item.val}
                      </div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Wage Valuation */}
                <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Season 11 Contract Valuation
                      </div>
                      <div className="font-mono-num text-2xl font-extrabold text-white">
                        {player.wage > 0 ? formatUsd(player.wage) : 'Free Agent'}
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-zinc-400">
                      Share of $2,650,000 Club Cap:{' '}
                      <strong className="text-white font-mono-num">
                        {((player.wage / ROFI_CLUB_BUDGET_CAP) * 100).toFixed(1)}%
                      </strong>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#0D0D0F] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-white to-zinc-400 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(4, (player.wage / 600000) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Radar Chart */}
                <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-white">Performance Radar</h2>
                      <p className="text-[11px] text-zinc-400">
                        vs average {player.division === 'Free Agent' ? 'ROFI' : player.division} player
                      </p>
                    </div>
                    <div className="flex gap-1 p-0.5 rounded-lg bg-[#0D0D0F] border border-white/10">
                      {(['Attacking', 'Balanced', 'Overall'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setRadarMode(m)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            radarMode === m
                              ? 'bg-white text-[#09090B]'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="flex justify-center">
                      <svg viewBox="0 0 230 210" className="w-56 h-48 overflow-visible" aria-label="Player radar chart">
                        {[0.33, 0.66, 1].map((ring) => (
                          <polygon
                            key={ring}
                            fill="none"
                            stroke="#27272A"
                            strokeWidth="1"
                            points={radarAxes.map((_, i) => toPoint(i, ring).join(',')).join(' ')}
                          />
                        ))}
                        {radarAxes.map((_, i) => {
                          const [x2, y2] = toPoint(i, 1);
                          return (
                            <line key={`axis-${i}`} x1={cx} y1={cy} x2={x2} y2={y2} stroke="#27272A" strokeWidth="1" />
                          );
                        })}
                        <polygon
                          fill="rgba(113, 113, 122, 0.12)"
                          stroke="#71717A"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          points={avgPolygon}
                        />
                        <polygon
                          fill="rgba(255, 255, 255, 0.22)"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          points={playerPolygon}
                        />
                        {radarAxes.map((ax, i) => {
                          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / radarAxes.length;
                          const lx = cx + Math.cos(angle) * (radius + 20);
                          const ly = cy + Math.sin(angle) * (radius + 16);
                          return (
                            <text
                              key={`lbl-${ax.label}`}
                              x={lx}
                              y={ly}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              fill="#D4D4D8"
                              fontSize="9"
                              fontWeight="600"
                            >
                              {ax.label}
                            </text>
                          );
                        })}
                      </svg>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {radarAxes.map((ax) => (
                        <div
                          key={`pill-${ax.label}`}
                          className="rounded-lg bg-[#0D0D0F] border border-white/[0.08] px-3 py-2 flex items-center justify-between text-[11px]"
                        >
                          <span className="text-zinc-400 truncate mr-1">{ax.label}</span>
                          <span className="font-mono-num font-bold whitespace-nowrap">
                            <span className="text-white">{ax.pFmt ? ax.pFmt(ax.pVal) : ax.fmt(ax.pVal)}</span>
                            <span className="text-zinc-600 mx-1">/</span>
                            <span className="text-zinc-400">{ax.fmt(ax.aVal)}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Comments */}
                <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 space-y-4">
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-zinc-300" />
                    <span>Profile Comments ({playerComments.length})</span>
                  </h2>
                  <form onSubmit={handleSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={`Leave a comment on ${player.username}'s profile...`}
                      aria-label="Write a profile comment"
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Post
                    </button>
                  </form>
                  <div className="space-y-2">
                    {playerComments.length === 0 ? (
                      <p className="text-xs text-zinc-400">No comments yet. Be the first to post!</p>
                    ) : (
                      playerComments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-lg bg-[#0D0D0F] border border-white/[0.08] p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">{c.authorName}</span>
                            <span className="text-[11px] text-zinc-400">{c.timeAgo}</span>
                          </div>
                          <p className="text-xs text-zinc-200">{c.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PLAYER DETAILS */}
            {activeTab === 'details' && (
              <div className="flex-1 p-6 sm:p-7 space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Roblox ID', val: player.robloxId ?? 'N/A' },
                    { label: 'Games Logged', val: String(gamesCount) },
                    { label: 'Goals / Game', val: goalsPerGame },
                    { label: 'Assists / Game', val: assistsPerGame },
                    { label: 'Pos Lock', val: player.posLock === 'NONE' ? 'FLEX POS' : player.posLock },
                    { label: 'Eligibility', val: player.eligibility },
                    { label: 'Division', val: player.division },
                    { label: 'Wage', val: player.wage > 0 ? formatUsd(player.wage) : 'N/A' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-[#131316] border border-white/[0.08] p-3.5 space-y-1"
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {item.label}
                      </div>
                      <div className="font-mono-num text-sm font-extrabold text-white truncate">
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recent Form Sparkline */}
                {formNodes.length > 0 && (
                  <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                        Recent Form ({formNodes.length} matches)
                      </h2>
                      <span className="text-[11px] text-zinc-400">{player.division}</span>
                    </div>
                    {ratedSparkNodes.length > 0 && (
                      <div className="relative h-16 px-4">
                        <svg viewBox="0 0 360 60" className="w-full h-full overflow-visible">
                          <line x1="0" y1="30" x2="360" y2="30" stroke="#27272A" strokeDasharray="3 3" />
                          {ratedSparkNodes.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#FFFFFF"
                              strokeWidth="2"
                              points={ratedSparkNodes
                                .map((n) => {
                                  const x =
                                    formNodes.length === 1
                                      ? 180
                                      : (n.idx / (formNodes.length - 1)) * 320 + 20;
                                  const y = 52 - ((Math.min(10, Math.max(5, n.rating)) - 5) / 5) * 44;
                                  return `${x},${y}`;
                                })
                                .join(' ')}
                            />
                          )}
                          {ratedSparkNodes.map((n) => {
                            const x =
                              formNodes.length === 1
                                ? 180
                                : (n.idx / (formNodes.length - 1)) * 320 + 20;
                            const y = 52 - ((Math.min(10, Math.max(5, n.rating)) - 5) / 5) * 44;
                            return (
                              <circle
                                key={`${n.matchId}-${n.idx}`}
                                cx={x}
                                cy={y}
                                r="4.5"
                                fill="#09090B"
                                stroke="#FFFFFF"
                                strokeWidth="2"
                              />
                            );
                          })}
                        </svg>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-around gap-3">
                      {formNodes.map((n, idx) => {
                        const tone = typeof n.rating === 'number' ? getRatingTone(n.rating) : null;
                        return (
                          <button
                            key={`fn-${n.matchId}-${idx}`}
                            type="button"
                            onClick={() => navigate(`/match/${n.matchId}`)}
                            className="flex flex-col items-center gap-1 cursor-pointer"
                            title={`vs ${n.oppName} (${n.label})`}
                          >
                            {tone && typeof n.rating === 'number' ? (
                              <span className={`font-mono-num text-[11px] font-extrabold px-2 py-0.5 rounded ${tone.bgClass} ${tone.textClass}`}>
                                {n.rating.toFixed(1)}
                              </span>
                            ) : (
                              <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-[#0D0D0F] border border-white/10 text-zinc-400">
                                —
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-bold ${
                                n.result === 'W'
                                  ? 'text-emerald-400'
                                  : n.result === 'D'
                                  ? 'text-zinc-300'
                                  : n.result === 'L'
                                  ? 'text-rose-400'
                                  : 'text-zinc-400'
                              }`}
                            >
                              {n.result}
                            </span>
                            <ClubCrest club={n.oppClub} clubName={n.oppName} size="sm" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Match History */}
                <div className="rounded-xl bg-[#131316] border border-white/[0.08] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-white/[0.08]">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                      Match History ({recentPlayedMatches.length > 0 ? recentPlayedMatches.length : clubFixtures.length})
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      {recentPlayedMatches.length > 0
                        ? 'Recorded Season 11 match appearances'
                        : `${player.clubName} Season 11 match schedule`}
                    </p>
                  </div>
                  {recentPlayedMatches.length === 0 && clubFixtures.length === 0 ? (
                    <div className="p-6 text-xs text-zinc-400">
                      Free Agent · no club fixtures logged for Season 11 yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {(recentPlayedMatches.length > 0 ? recentPlayedMatches : clubFixtures).map((m) => {
                        const { home, away } = getMatchLineups(m);
                        const pr = [...home, ...away].find((r) => r.playerId === player.id);
                        const tone =
                          pr && typeof pr.rating === 'number' ? getRatingTone(pr.rating) : null;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => navigate(`/match/${m.id}`)}
                            className="w-full px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.03] text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono-num text-[11px] font-bold text-zinc-300 w-10 shrink-0">
                                GW{m.gameweek ?? 1}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400 w-28 shrink-0">
                                <CompetitionLogo competition={m.competition} size="xs" />
                                <span className="truncate">{m.competition}</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white min-w-0">
                                <ClubCrest clubs={clubs} clubName={m.homeClubName} size="xs" />
                                <span className="truncate">{m.homeClubName}</span>
                                <span className="font-mono-num text-zinc-300 mx-0.5 shrink-0">
                                  {m.status === 'FT' ? `${m.homeScore} – ${m.awayScore}` : 'vs'}
                                </span>
                                <span className="truncate">{m.awayClubName}</span>
                                <ClubCrest clubs={clubs} clubName={m.awayClubName} size="xs" />
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {pr ? (
                                <>
                                  <span className="text-[11px] text-zinc-300 font-mono-num">
                                    {pr.goals > 0 ? `${pr.goals}G ` : ''}
                                    {pr.assists > 0 ? `${pr.assists}A ` : ''}
                                    {pr.cleanSheets > 0 ? 'CS ' : ''}
                                    {pr.isMotm ? 'MOTM' : ''}
                                  </span>
                                  {tone && typeof pr.rating === 'number' ? (
                                    <span className={`font-mono-num text-xs font-bold px-2 py-0.5 rounded ${tone.bgClass} ${tone.textClass}`}>
                                      {pr.rating.toFixed(1)}
                                    </span>
                                  ) : (
                                    <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#0D0D0F] border border-white/10 text-zinc-400">
                                      —
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-[11px] font-semibold text-zinc-400">
                                  {m.status === 'FT' ? 'FT (DNP)' : 'Upcoming'}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: PLAYER TRAITS (PLAYSTYLES + CUSTOM CARDS) */}
            {activeTab === 'traits' && (
              <div className="flex-1 p-6 sm:p-7 space-y-6">
                {/* PlayStyles */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-extrabold text-white flex items-center gap-2 uppercase tracking-wider">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>PlayStyles ({playStyles.length})</span>
                      </h2>
                      <p className="text-xs text-zinc-400">
                        In-game traits and PlayStyle+ specialties assigned to {player.username}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditor('playstyles')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add PlayStyle</span>
                      </button>
                    )}
                  </div>

                  {playStyles.length === 0 ? (
                    <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-5 text-xs text-zinc-400">
                      No PlayStyles added yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {playStyles.map((ps) => {
                        const description = getPlayStyleDescription(ps.name, ps.note);
                        return (
                          <div
                            key={ps.id}
                            className={`group rounded-xl p-4 border flex items-start justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 ${
                              ps.tier === 'Plus+'
                                ? 'bg-gradient-to-br from-amber-500/15 via-[#131316] to-[#0D0D0F] border-amber-400/45 hover:border-amber-300/70 hover:shadow-[0_10px_28px_-12px_rgba(245,158,11,0.45)]'
                                : 'bg-[#131316] border-white/[0.08] hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <PlayStyleDiamond
                                name={ps.name}
                                tier={ps.tier}
                                category={ps.category}
                                size="md"
                              />
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-extrabold text-white truncate">
                                    {ps.name}
                                  </span>
                                  <span
                                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                      ps.tier === 'Plus+'
                                        ? 'bg-amber-400 text-[#09090B]'
                                        : 'bg-zinc-800 text-zinc-200'
                                    }`}
                                  >
                                    {ps.tier === 'Plus+' ? 'PS+' : 'PS'}
                                  </span>
                                </div>
                                {description && (
                                  <p className="text-[11px] text-zinc-300 leading-snug">
                                    {description}
                                  </p>
                                )}
                                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                                  {ps.category ?? 'Custom'}
                                </div>
                              </div>
                            </div>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeletePlayStyle(ps.id)}
                                aria-label={`Remove PlayStyle ${ps.name}`}
                                className="text-zinc-400 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Custom Cards */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">
                        Special Cards ({customCards.length})
                      </h2>
                      <p className="text-xs text-zinc-400">
                        {customCards.length > 0
                          ? 'Click any card to flip details'
                          : 'No custom cards added yet.'}
                      </p>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => openEditor('cards')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Card</span>
                      </button>
                    )}
                  </div>

                  {customCards.length > 0 && (
                    <div className="flex flex-wrap gap-5">
                      {customCards.map((card) => {
                        const theme = getCardThemeStyle(card.edition);
                        const isFlipped = flippedCardId === card.id;
                        return (
                          <div key={card.id} className="relative">
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCard(card.id)}
                                aria-label={`Delete card ${card.title}`}
                                className="absolute -top-2 -right-2 z-20 w-7 h-7 rounded-full bg-[#0D0D0F] border border-white/15 text-zinc-400 hover:text-rose-400 flex items-center justify-center shadow-lg cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setFlippedCardId((cur) => (cur === card.id ? null : card.id))
                              }
                              className={`w-56 rounded-2xl p-4 text-left border shadow-xl transition-all cursor-pointer ${theme.wrapper}`}
                            >
                              {!isFlipped ? (
                                <div className="space-y-3">
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <div className={`font-mono-num text-2xl font-extrabold leading-none ${theme.accent}`}>
                                        {card.ovr}
                                      </div>
                                      {card.positionLabel && (
                                        <div className="text-[11px] font-extrabold text-zinc-200 mt-0.5">
                                          {card.positionLabel}
                                        </div>
                                      )}
                                      <div className="mt-1.5">
                                        <ClubCrest club={club} clubName={player.clubName} size="sm" />
                                      </div>
                                    </div>
                                    {card.imageUrl ? (
                                      <img
                                        src={card.imageUrl}
                                        alt={card.title}
                                        className="w-24 h-24 rounded-xl object-cover border border-white/10 bg-[#0D0D0F]"
                                      />
                                    ) : (
                                      <PlayerAvatar player={player} shape="rounded" sizeClass="w-24 h-24" />
                                    )}
                                  </div>
                                  <div className="border-t border-b border-white/15 py-1 text-center">
                                    <div className="text-xs font-extrabold text-white truncate">
                                      {player.username}
                                    </div>
                                    <div className="text-[10px] font-semibold text-zinc-300 uppercase truncate">
                                      {card.title}
                                    </div>
                                  </div>
                                  {(() => {
                                    const cl = getCardStatLabels(
                                      isGk || (card.positionLabel?.toUpperCase() ?? '') === 'GK'
                                    );
                                    return (
                                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono-num font-bold text-white">
                                        <div className="flex justify-between"><span>{card.pac}</span><span className="text-zinc-400">{cl.pac}</span></div>
                                        <div className="flex justify-between"><span>{card.dri}</span><span className="text-zinc-400">{cl.dri}</span></div>
                                        <div className="flex justify-between"><span>{card.sho}</span><span className="text-zinc-400">{cl.sho}</span></div>
                                        <div className="flex justify-between"><span>{card.def}</span><span className="text-zinc-400">{cl.def}</span></div>
                                        <div className="flex justify-between"><span>{card.pas}</span><span className="text-zinc-400">{cl.pas}</span></div>
                                        <div className="flex justify-between"><span>{card.phy}</span><span className="text-zinc-400">{cl.phy}</span></div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              ) : (
                                <div className="space-y-2 py-2 text-xs">
                                  <div className={`text-[11px] font-bold uppercase tracking-wider ${theme.accent}`}>
                                    {card.title} · Details
                                  </div>
                                  <div className="text-sm font-extrabold text-white truncate">
                                    {player.username}
                                  </div>
                                  <div className="space-y-1 pt-2 border-t border-white/10 text-[11px]">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-zinc-400">Club</span>
                                      <span className="inline-flex items-center gap-1.5 text-white font-semibold truncate">
                                        {player.clubId !== 'free-agent' && (
                                          <ClubCrest club={club} clubName={player.clubName} size="xs" />
                                        )}
                                        <span className="truncate">{player.clubName}</span>
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-zinc-400">Wage</span>
                                      <span className="font-mono-num text-emerald-400 font-bold">
                                        {player.wage > 0 ? formatUsd(player.wage) : 'N/A'}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-zinc-400">PlayStyles</span>
                                      <span className="text-white font-semibold">{playStyles.length}</span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {isAdmin && onSaveOverride && editorOpen && (
        <PlayerAdminEditor
          open={editorOpen}
          initialTab={editorTab}
          player={player}
          clubs={clubs}
          onClose={() => setEditorOpen(false)}
          onSave={onSaveOverride}
          onUploadImage={onUploadImage}
        />
      )}
    </div>
  );
};

export const PlayerCompareView: React.FC<{ players: Player[] }> = ({ players }) => {
  const [pAId, setPAId] = useState(players[0]?.id ?? '');
  const [pBId, setPBId] = useState(players[1]?.id ?? '');

  const pA = players.find((p) => p.id === pAId) ?? players[0];
  const pB = players.find((p) => p.id === pBId) ?? players[1] ?? players[0];

  if (!pA || !pB) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="border-b border-white/[0.08] pb-4">
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            Head-to-Head Comparison
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Compare Two Players
          </h1>
        </div>
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-8 text-center text-xs text-zinc-400">
          Loading players from the spreadsheet...
        </div>
      </div>
    );
  }

  const metrics: { label: string; a: number; b: number; fmt?: (n: number) => string }[] = [
    { label: 'Playersheet OVR', a: pA.ovr, b: pB.ovr },
    { label: 'ROFI Score (1–10)', a: pA.prsScore, b: pB.prsScore, fmt: (n) => (n > 0 ? n.toFixed(2) : '—') },
    { label: 'Goals', a: pA.goals, b: pB.goals },
    { label: 'Assists', a: pA.assists, b: pB.assists },
    { label: 'Clean Sheets', a: pA.cleanSheets, b: pB.cleanSheets },
    { label: 'MOTMs', a: pA.motms, b: pB.motms },
    { label: 'Wage', a: pA.wage, b: pB.wage, fmt: (n) => formatUsd(n) },
  ];

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-white/[0.08] pb-4">
        <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
          Head-to-Head Comparison
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
          Compare Two Players
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-4 flex items-center gap-3">
          <PlayerAvatar player={pA} size="lg" />
          <div className="flex-1 min-w-0">
            <label htmlFor="compare-a" className="text-[11px] text-zinc-400 block mb-1">
              Player A
            </label>
            <select
              id="compare-a"
              value={pA.id}
              onChange={(e) => setPAId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-white/40"
            >
              {players.slice(0, 150).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.username} ({p.playerClass} · {p.ovr} · {p.clubName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-4 flex items-center gap-3">
          <PlayerAvatar player={pB} size="lg" />
          <div className="flex-1 min-w-0">
            <label htmlFor="compare-b" className="text-[11px] text-zinc-400 block mb-1">
              Player B
            </label>
            <select
              id="compare-b"
              value={pB.id}
              onChange={(e) => setPBId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-white/40"
            >
              {players.slice(0, 150).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.username} ({p.playerClass} · {p.ovr} · {p.clubName})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 divide-y divide-white/[0.06]">
        {metrics.map((m) => {
          const total = m.a + m.b || 1;
          const pctA = Math.round((m.a / total) * 100);
          return (
            <div key={m.label} className="py-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`font-mono-num font-bold ${
                    m.a >= m.b ? 'text-white' : 'text-zinc-400'
                  }`}
                >
                  {m.fmt ? m.fmt(m.a) : m.a}
                </span>
                <span className="font-semibold text-zinc-400">{m.label}</span>
                <span
                  className={`font-mono-num font-bold ${
                    m.b >= m.a ? 'text-white' : 'text-zinc-400'
                  }`}
                >
                  {m.fmt ? m.fmt(m.b) : m.b}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#0D0D0F] overflow-hidden flex">
                <div className="bg-white" style={{ width: `${pctA}%` }} />
                <div className="bg-zinc-600 flex-1" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const TeamsView: React.FC<{
  mode: 'all' | 'top25' | 'liveteams';
  clubs: Club[];
  navigate: (route: string) => void;
}> = ({ mode, clubs, navigate }) => {
  const [divisionFilter, setDivisionFilter] = useState('ALL');
  const sorted = clubs
    .filter((c) => divisionFilter === 'ALL' || c.division === divisionFilter)
    .slice()
    .sort((a, b) => {
      if (mode === 'liveteams') {
        const ptsA = a.wins * 3 + a.draws;
        const ptsB = b.wins * 3 + b.draws;
        if (ptsB !== ptsA) return ptsB - ptsA;
        return (b.gf - b.ga) - (a.gf - a.ga);
      }
      return b.elo - a.elo;
    });

  const title =
    mode === 'top25'
      ? 'Top 24 Season 11 Clubs'
      : mode === 'liveteams'
      ? 'S11 Live Club Ranking'
      : 'All ROFI S11 Clubs';

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 · {clubs.length} Registered Clubs
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            {title}
          </h1>
        </div>
        <select
          value={divisionFilter}
          onChange={(e) => setDivisionFilter(e.target.value)}
          aria-label="Filter clubs by division"
          className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
        >
          <option value="ALL">All Divisions</option>
          <option value="Division 1">Division 1</option>
          <option value="Division 2">Division 2</option>
          <option value="Division 3">Division 3</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((club, idx) => (
          <button
            key={club.id}
            type="button"
            onClick={() => navigate(`/club/${club.id}`)}
            className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/25 p-5 text-left transition-colors cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <ClubCrest club={club} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white truncate">{club.name}</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {club.division} · {club.stadium}
                  </div>
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold text-zinc-300">#{idx + 1}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-300 pt-2 border-t border-white/[0.06]">
              <span>
                Roster:{' '}
                <strong
                  className={`font-mono-num ${
                    club.rosterStatus === 'LEGAL' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {club.rosterCount}/14 · {club.rosterStatus === 'LEGAL' ? 'LEGAL' : 'NEED PLAYERS'}
                </strong>
              </span>
              <span className="font-mono-num text-white font-semibold">
                {formatUsd(club.budgetUsed)}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const ClubProfileView: React.FC<{
  clubId: string;
  clubs: Club[];
  players: Player[];
  matches: Match[];
  navigate: (route: string) => void;
  isAdmin?: boolean;
  onEditClub?: (clubId: string) => void;
}> = ({ clubId, clubs, players, matches, navigate, isAdmin = false, onEditClub }) => {
  const club = clubs.find((c) => c.id === clubId);
  if (!club) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold text-white">Club not found</h1>
        <button
          type="button"
          onClick={() => navigate('/teams')}
          className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
        >
          Back to Teams
        </button>
      </div>
    );
  }

  const roster = players
    .filter((p) => p.clubId === club.id)
    .slice()
    .sort((a, b) => b.ovr - a.ovr);
  const clubMatches = matches.filter(
    (m) => m.homeClubId === club.id || m.awayClubId === club.id
  );

  return (
    <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/teams')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Teams</span>
      </button>

      <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ClubCrest club={club} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-white">{club.name}</h1>
              {isAdmin && onEditClub && (
                <button
                  type="button"
                  onClick={() => onEditClub(club.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-zinc-200 text-[11px] font-bold text-[#09090B] cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Edit Club</span>
                </button>
              )}
            </div>
            <p className="text-xs text-zinc-400">
              {club.division} · {club.stadium} · Manager: <span className="text-white">{club.manager}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <div className="text-right">
            <div className="font-mono-num text-lg font-extrabold text-white">
              {formatUsd(club.budgetUsed)}
            </div>
            <div className="text-[11px] text-zinc-400">
              Used ({formatUsd(club.budgetLeft)} left)
            </div>
          </div>
          <div className="text-right">
            <div
              className={`font-mono-num text-sm font-extrabold ${
                club.rosterStatus === 'LEGAL' ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {club.rosterStatus}
            </div>
            <div className="text-[11px] text-zinc-400">{club.rosterCount} / 14 Slots</div>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-lg font-extrabold text-white">
              {club.wins}-{club.draws}-{club.losses}
            </div>
            <div className="text-[11px] text-zinc-400">S11 Record</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-[#131316] border border-white/[0.08] p-5 space-y-3">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Teamsheet Roster ({roster.length} Players)
          </h2>
          {roster.length === 0 ? (
            <p className="text-xs text-zinc-400">No players registered on Teamsheet yet.</p>
          ) : (
            <div className="space-y-2">
              {roster.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/player/${p.id}`)}
                  className="w-full rounded-xl bg-[#0D0D0F] border border-white/[0.08] hover:border-white/25 p-3 flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs text-zinc-400 w-5">{i + 1}</span>
                    <PlayerAvatar player={p} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{p.username}</div>
                      <div className="text-[11px] text-zinc-400 flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] leading-none ${getClassBadgeStyle(p.playerClass)}`}>
                          {p.playerClass}
                        </span>
                        {isGoalkeeper(p) && (
                          <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-400/40 text-teal-300 text-[10px] font-extrabold leading-none">
                            GK
                          </span>
                        )}
                        <span>{p.ovr} OVR · {p.role}</span>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0">
                    {formatUsd(p.wage)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#131316] border border-white/[0.08] p-5 space-y-3">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Season 11 Fixtures ({clubMatches.length})
          </h2>
          <div className="space-y-2">
            {clubMatches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate(`/match/${m.id}`)}
                className="w-full rounded-xl bg-[#0D0D0F] border border-white/[0.08] hover:border-white/25 p-3 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-white max-w-full">
                    <ClubCrest clubs={clubs} clubName={m.homeClubName} size="xs" />
                    <span className="truncate">{m.homeClubName}</span>
                    <span className="font-mono-num text-zinc-300 shrink-0">
                      {m.status === 'UPCOMING' ? 'vs' : `${m.homeScore} – ${m.awayScore}`}
                    </span>
                    <span className="truncate">{m.awayClubName}</span>
                    <ClubCrest clubs={clubs} clubName={m.awayClubName} size="xs" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <CompetitionLogo competition={m.competition} size="xs" />
                    <span>{m.competition} · {m.stage}</span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-zinc-300 shrink-0">
                  {m.status === 'FT' ? 'Report →' : 'Preview →'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const BestXIsView: React.FC<{
  players: Player[];
  clubs?: Club[];
  bestXIs?: typeof BEST_XIS;
  navigate: (route: string) => void;
}> = ({ players, clubs = [], bestXIs, navigate }) => {
  const [xiKey, setXiKey] = useState<'s11-gw1-totw' | 's11-class-x'>('s11-gw1-totw');
  const active = (bestXIs ?? BEST_XIS)[xiKey];

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 · Featured Lineups
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            {active.title}
          </h1>
          <p className="text-xs text-zinc-300 mt-1">{active.subtitle}</p>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setXiKey('s11-gw1-totw')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              xiKey === 's11-gw1-totw' ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            GW1 Best XI
          </button>
          <button
            type="button"
            onClick={() => setXiKey('s11-class-x')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              xiKey === 's11-class-x' ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Highest Rated XI
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
        {active.slots.map((slot, i) => {
          const player = players.find((p) => p.id === slot.playerId);
          if (!player) return null;
          return (
            <button
              key={`${slot.role}-${i}`}
              type="button"
              onClick={() => navigate(`/player/${player.id}`)}
              title={
                player.avgRating !== null
                  ? `ROFI Score (${player.prsScore.toFixed(2)}): Average of 1–10 match ratings`
                  : 'ROFI Score: No rated matches yet'
              }
              className="rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/30 p-4 flex items-center justify-between text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-num text-[11px] font-extrabold text-zinc-300 w-12 shrink-0">
                  {slot.role}
                </span>
                <PlayerAvatar player={player} size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{player.username}</div>
                  <div className="text-[11px] text-zinc-400 truncate inline-flex items-center gap-1.5 max-w-full">
                    {player.clubId !== 'free-agent' && (
                      <ClubCrest clubs={clubs} clubName={player.clubName} size="xs" />
                    )}
                    <span className="truncate">{player.clubName}</span>
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 ml-2">
                <div className="font-mono-num text-xs font-bold text-white">
                  {player.avgRating !== null ? player.prsScore.toFixed(2) : '—'}
                </div>
                <div className="text-[9px] font-semibold tracking-wider text-zinc-500 uppercase">
                  ROFI
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const SquadBuilderView: React.FC<{ players: Player[]; clubs?: Club[] }> = ({ players, clubs = [] }) => {
  const BUDGET_LIMIT = ROFI_CLUB_BUDGET_CAP;
  const FORMATIONS: Record<string, Position[]> = {
    'Minimum Legal (9 Slots)': ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'ST'],
    '7v7 Matchday': ['GK', 'LB', 'CB', 'RB', 'CDM', 'CAM', 'ST'],
    'Full 11v11': ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'ST', 'RW'],
  };

  const [formation, setFormation] = useState<string>('Minimum Legal (9 Slots)');
  const positions = FORMATIONS[formation];
  const [slots, setSlots] = useState<Array<Player | null>>(() => {
    const used = new Set<string>();
    return positions.map((pos) => {
      const match = players.find((p) => p.position === pos && !used.has(p.id)) ?? null;
      if (match) used.add(match.id);
      return match;
    });
  });
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);

  const handleFormationChange = (next: string) => {
    setFormation(next);
    const nextPos = FORMATIONS[next];
    setSlots(nextPos.map(() => null));
    setActiveSlotIdx(0);
  };

  const budget = validateSquadBudget(slots, BUDGET_LIMIT);
  const selectedIds = new Set(slots.filter((s): s is Player => s !== null).map((s) => s.id));

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Teamsheet Wage Planner ($2,650,000 Cap)
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Squad Builder
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={formation}
            onChange={(e) => handleFormationChange(e.target.value)}
            aria-label="Select squad formation"
            className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-white/40"
          >
            {Object.keys(FORMATIONS).map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSlots(positions.map(() => null))}
            className="px-3 py-1.5 rounded-lg bg-[#131316] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            Clear Squad
          </button>
        </div>
      </div>

      {/* Budget Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-4">
          <div className="text-[11px] text-zinc-400">Budget Used</div>
          <div
            className={`font-mono-num text-lg sm:text-xl font-extrabold ${
              budget.isOverBudget ? 'text-rose-400' : 'text-white'
            }`}
          >
            {formatUsd(budget.totalCost)}
          </div>
        </div>
        <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-4">
          <div className="text-[11px] text-zinc-400">Budget Left</div>
          <div
            className={`font-mono-num text-lg sm:text-xl font-extrabold ${
              budget.isOverBudget ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatUsd(budget.remaining)}
          </div>
        </div>
        <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-4">
          <div className="text-[11px] text-zinc-400">Roster Status</div>
          <div className="font-mono-num text-lg sm:text-xl font-extrabold text-white">
            {budget.filledCount} / {positions.length}
          </div>
        </div>
        <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-4">
          <div className="text-[11px] text-zinc-400">Average OVR</div>
          <div className="font-mono-num text-lg sm:text-xl font-extrabold text-white">
            {budget.avgScore.toFixed(1)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Slots */}
        <div className="lg:col-span-6 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Formation Slots (Click a slot to assign)
          </h2>
          {positions.map((pos, idx) => {
            const assigned = slots[idx];
            const isSelected = activeSlotIdx === idx;
            return (
              <div
                key={`${pos}-${idx}`}
                className={`rounded-xl bg-[#131316] border p-3 flex items-center justify-between gap-3 transition-colors ${
                  isSelected ? 'border-white' : 'border-white/[0.08]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveSlotIdx(idx)}
                  className="flex-1 flex items-center gap-3 text-left cursor-pointer min-w-0"
                >
                  <span className="font-mono-num text-xs font-bold text-zinc-200 w-9 shrink-0">
                    {pos}
                  </span>
                  {assigned ? (
                    <>
                      <PlayerAvatar player={assigned} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{assigned.username}</div>
                        <div className="text-[11px] text-zinc-400 truncate inline-flex items-center gap-1.5 max-w-full">
                          {assigned.clubId !== 'free-agent' && (
                            <ClubCrest clubs={clubs} clubName={assigned.clubName} size="xs" />
                          )}
                          <span className="truncate">
                            {assigned.clubName} · <span className={`font-extrabold ${getClassTextColor(assigned.playerClass)}`}>{assigned.playerClass}</span> ({assigned.ovr}) · {formatUsd(assigned.wage)}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-zinc-400">Empty {pos} slot — select player</span>
                  )}
                </button>
                {assigned && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = slots.slice();
                      next[idx] = null;
                      setSlots(next);
                    }}
                    className="text-xs text-zinc-400 hover:text-rose-400 px-2 py-1 cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Player Picker */}
        <div className="lg:col-span-6 rounded-2xl bg-[#131316] border border-white/[0.08] p-4 space-y-3">
          <div className="text-xs font-bold text-white">
            Pick player for Slot #{activeSlotIdx + 1} ({positions[activeSlotIdx]})
          </div>
          <div className="max-h-[460px] overflow-y-auto space-y-1.5 pr-1">
            {players.slice(0, 120).map((p) => {
              const alreadyUsed = selectedIds.has(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={alreadyUsed}
                  onClick={() => {
                    const next = slots.slice();
                    next[activeSlotIdx] = p;
                    setSlots(next);
                  }}
                  className={`w-full rounded-lg px-3 py-2 flex items-center justify-between text-left transition-colors ${
                    alreadyUsed
                      ? 'opacity-40 cursor-not-allowed bg-[#0D0D0F]'
                      : 'bg-[#0D0D0F] hover:bg-[#1B1B1F] cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar player={p} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{p.username}</div>
                      <div className="text-[11px] text-zinc-400 truncate inline-flex items-center gap-1.5 max-w-full">
                        {p.clubId !== 'free-agent' && (
                          <ClubCrest clubs={clubs} clubName={p.clubName} size="xs" />
                        )}
                        <span className="truncate">
                          <span className={`font-extrabold ${getClassTextColor(p.playerClass)}`}>Class {p.playerClass}</span> · {p.ovr} OVR · {p.clubName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-xs font-bold text-emerald-400">
                      {formatUsd(p.wage)}
                    </div>
                    <div className="font-mono-num text-[10px] text-zinc-400">
                      {alreadyUsed ? 'In Squad' : p.avgRating !== null ? p.prsScore.toFixed(2) : '—'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ClubH2HView: React.FC<{
  clubs: Club[];
  matches: Match[];
  navigate: (route: string) => void;
}> = ({ clubs, matches, navigate }) => {
  const [clubAId, setClubAId] = useState('atletico-madrid');
  const [clubBId, setClubBId] = useState('fc-barcelona');

  const clubA = clubs.find((c) => c.id === clubAId) ?? clubs[0];
  const clubB = clubs.find((c) => c.id === clubBId) ?? clubs[1] ?? clubs[0];

  if (!clubA || !clubB) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="border-b border-white/[0.08] pb-4">
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            Club Head-to-Head
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Season 11 Club Record
          </h1>
        </div>
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-8 text-center text-xs text-zinc-400">
          Loading clubs from the spreadsheet...
        </div>
      </div>
    );
  }

  const h2h = computeClubH2H(clubA.id, clubB.id, matches);

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-white/[0.08] pb-4">
        <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
          Club Head-to-Head
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
          Season 11 Club Record
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-4 flex items-center gap-3">
          <ClubCrest club={clubA} size="md" />
          <select
            value={clubA.id}
            onChange={(e) => setClubAId(e.target.value)}
            aria-label="Select Club A"
            className="flex-1 px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-white/40"
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.division})
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-4 flex items-center gap-3">
          <ClubCrest club={clubB} size="md" />
          <select
            value={clubB.id}
            onChange={(e) => setClubBId(e.target.value)}
            aria-label="Select Club B"
            className="flex-1 px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs font-bold text-white focus:outline-none focus:border-white/40"
          >
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.division})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-6 grid grid-cols-3 text-center gap-4">
        <div>
          <div className="font-mono-num text-3xl font-extrabold text-white">
            {h2h.clubAWins}
          </div>
          <div className="text-xs text-zinc-300 mt-1">{clubA.name} Wins</div>
          <div className="text-[11px] text-zinc-400 font-mono-num">{h2h.clubAGoals} Goals</div>
        </div>
        <div>
          <div className="font-mono-num text-3xl font-extrabold text-zinc-400">{h2h.draws}</div>
          <div className="text-xs text-zinc-300 mt-1">Draws</div>
          <div className="text-[11px] text-zinc-400 font-mono-num">{h2h.matches.length} Played</div>
        </div>
        <div>
          <div className="font-mono-num text-3xl font-extrabold text-emerald-400">
            {h2h.clubBWins}
          </div>
          <div className="text-xs text-zinc-300 mt-1">{clubB.name} Wins</div>
          <div className="text-[11px] text-zinc-400 font-mono-num">{h2h.clubBGoals} Goals</div>
        </div>
      </div>

      <div className="space-y-2.5">
        {h2h.matches.length === 0 ? (
          <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-6 text-center text-xs text-zinc-400">
            No played S11 matches between {clubA.name} and {clubB.name} yet.
          </div>
        ) : (
          h2h.matches.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => navigate(`/match/${m.id}`)}
              className="w-full rounded-xl bg-[#131316] border border-white/[0.08] p-4 flex items-center justify-between text-left hover:border-white/25 cursor-pointer"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-white max-w-full">
                  <ClubCrest clubs={clubs} clubName={m.homeClubName} size="xs" />
                  <span className="truncate">{m.homeClubName}</span>
                  <span className="font-mono-num text-zinc-300 shrink-0">{m.homeScore} – {m.awayScore}</span>
                  <span className="truncate">{m.awayClubName}</span>
                  <ClubCrest clubs={clubs} clubName={m.awayClubName} size="xs" />
                </div>
                <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                  <CompetitionLogo competition={m.competition} size="xs" />
                  <span>{m.competition} · {m.stage} · {m.dateLabel}</span>
                </div>
              </div>
              <span className="text-xs font-semibold text-zinc-300">Match Report →</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
