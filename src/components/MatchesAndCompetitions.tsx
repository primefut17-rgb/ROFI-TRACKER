import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  Inbox,
  Link2,
  Lock,
  PlayCircle,
  Search,
  Trophy,
} from 'lucide-react';
import {
  AdminMatchOverride,
  BracketTie,
  Club,
  CompetitionInfo,
  CupBracketsMap,
  Match,
  MatchLineupPlayer,
  Player,
} from '../types/prs';
import {
  computeLeagueStandings,
  computeTeamAverageRating,
  getMatchLineups,
  getPitchCoordinates,
  getRatingTone,
} from '../utils/prsLogic';
import { ClubCrest, CompetitionLogo, PlayerAvatar, findClubByName } from './VisualBadges';
import { MatchAdminEditor, MatchEditorTab } from './MatchAdminEditor';

interface SharedNavProps {
  clubs: Club[];
  players: Player[];
  matches: Match[];
  competitions: CompetitionInfo[];
  navigate: (route: string) => void;
}

export const MatchCentreView: React.FC<SharedNavProps> = ({
  clubs,
  matches,
  competitions,
  navigate,
}) => {
  const [compFilter, setCompFilter] = useState<string>('ALL');
  const [gwFilter, setGwFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'FT' | 'LIVE' | 'UPCOMING'>('ALL');
  const [query, setQuery] = useState('');

  const filtered = matches.filter((m) => {
    if (compFilter !== 'ALL' && m.competition !== compFilter) return false;
    if (gwFilter !== 'ALL' && String(m.gameweek ?? '') !== gwFilter) return false;
    if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
    const q = query.trim().toLowerCase();
    if (
      q &&
      !m.homeClubName.toLowerCase().includes(q) &&
      !m.awayClubName.toLowerCase().includes(q) &&
      !m.competition.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 · Calendar
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Fixtures &amp; Results
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter club..."
              aria-label="Filter matches by club"
              className="pl-8 pr-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/40"
            />
          </div>
          <select
            value={gwFilter}
            onChange={(e) => setGwFilter(e.target.value)}
            aria-label="Filter by gameweek"
            className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
          >
            {(() => {
              const gws = Array.from(
                new Set([
                  1,
                  2,
                  3,
                  4,
                  5,
                  6,
                  7,
                  ...matches
                    .map((m) => m.gameweek)
                    .filter((g): g is number => typeof g === 'number' && g > 0),
                ])
              ).sort((a, b) => a - b);
              return (
                <>
                  <option value="ALL">
                    All Gameweeks (GW{gws[0]}–{gws[gws.length - 1]})
                  </option>
                  {gws.map((gw) => (
                    <option key={gw} value={String(gw)}>
                      Gameweek {gw}
                    </option>
                  ))}
                </>
              );
            })()}
          </select>
          <select
            value={compFilter}
            onChange={(e) => setCompFilter(e.target.value)}
            aria-label="Filter by competition"
            className="px-3 py-1.5 rounded-lg bg-[#0D0D0F] border border-white/10 text-xs text-white focus:outline-none focus:border-white/40"
          >
            <option value="ALL">All Competitions</option>
            {competitions
              .filter((c) => c.name.startsWith('Division '))
              .map((c) => (
                <option key={c.slug} value={c.name}>
                  {c.name}
                </option>
              ))}
            <option value="UCL">UCL</option>
            <option value="UEL">UEL</option>
            <option value="UECL">UECL</option>
          </select>
        </div>
      </div>

      {/* Status Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
        {(['ALL', 'FT', 'UPCOMING'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === st
                ? 'bg-white text-[#09090B]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {st === 'ALL' ? 'All Matches' : st === 'FT' ? 'Finished' : 'Upcoming'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No matches matched your filter</p>
          <p className="text-xs text-zinc-400">Try clearing the club search, gameweek or division filter.</p>
          <button
            type="button"
            onClick={() => {
              setCompFilter('ALL');
              setGwFilter('ALL');
              setStatusFilter('ALL');
              setQuery('');
            }}
            className="mt-2 px-4 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((m) => {
            const homeClub = clubs.find((c) => c.id === m.homeClubId);
            const awayClub = clubs.find((c) => c.id === m.awayClubId);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate(`/match/${m.id}`)}
                className="rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/25 p-4 text-left transition-colors cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-300 min-w-0 truncate">
                    <CompetitionLogo competition={m.competition} size="xs" />
                    <span className="truncate">{m.competition} · {m.stage}</span>
                  </span>
                  <span
                    className={`font-semibold ${
                      m.status === 'LIVE'
                        ? 'text-emerald-400'
                        : m.status === 'UPCOMING'
                        ? 'text-zinc-200'
                        : 'text-zinc-400'
                    }`}
                  >
                    {m.status === 'LIVE'
                      ? `LIVE ${m.minuteLabel}`
                      : m.status === 'UPCOMING'
                      ? m.dateLabel
                      : m.note
                      ? `FT · ${m.note}`
                      : `FT · ${m.dateLabel}`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <ClubCrest club={homeClub} clubName={m.homeClubName} size="md" />
                    <span className="font-bold text-sm text-white truncate">{m.homeClubName}</span>
                  </div>
                  <div className="font-mono-num text-lg font-extrabold px-3 py-1 rounded-lg bg-[#0D0D0F] border border-white/[0.08] text-white shrink-0">
                    {m.status === 'UPCOMING' ? 'vs' : `${m.homeScore} – ${m.awayScore}`}
                  </div>
                  <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
                    <span className="font-bold text-sm text-white truncate text-right">
                      {m.awayClubName}
                    </span>
                    <ClubCrest club={awayClub} clubName={m.awayClubName} size="md" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const StatIconsRow: React.FC<{ p: MatchLineupPlayer; compact?: boolean }> = ({
  p,
  compact = false,
}) => {
  const hasAny =
    p.goals > 0 || p.assists > 0 || p.cleanSheets > 0 || p.isMotm || p.mention;
  if (!hasAny) return null;
  const sz = compact ? 'text-[10px]' : 'text-xs';
  return (
    <span className={`inline-flex items-center gap-1 ${sz} leading-none`}>
      {p.goals > 0 && (
        <span title={`${p.goals} goal${p.goals > 1 ? 's' : ''}`}>
          ⚽{p.goals > 1 ? <sup className="text-[9px] font-bold ml-0.5">{p.goals}</sup> : null}
        </span>
      )}
      {p.assists > 0 && (
        <span title={`${p.assists} assist${p.assists > 1 ? 's' : ''}`}>
          👟{p.assists > 1 ? <sup className="text-[9px] font-bold ml-0.5">{p.assists}</sup> : null}
        </span>
      )}
      {p.cleanSheets > 0 && <span title="Clean sheet">🧤</span>}
      {p.isMotm && <span title="Man of the Match">🏆</span>}
      {p.mention && <span title="Honourable mention">🏅</span>}
    </span>
  );
};

const ComparisonStatBar: React.FC<{
  label: string;
  homeVal: number | string;
  awayVal: number | string;
  homeNum: number;
  awayNum: number;
}> = ({ label, homeVal, awayVal, homeNum, awayNum }) => {
  const total = homeNum + awayNum;
  const homePct = total > 0 ? Math.round((homeNum / total) * 100) : 50;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-mono-num">
        <span className="font-bold text-white w-12 text-left">{homeVal}</span>
        <span className="text-[11px] font-sans font-medium text-zinc-400">{label}</span>
        <span className="font-bold text-white w-12 text-right">{awayVal}</span>
      </div>
      <div className="h-1.5 rounded-full bg-[#0D0D0F] overflow-hidden flex gap-0.5">
        <div
          className="h-full bg-white rounded-l-full transition-all"
          style={{ width: `${homePct}%` }}
        />
        <div
          className="h-full bg-zinc-600 rounded-r-full flex-1 transition-all"
        />
      </div>
    </div>
  );
};

export const MatchDetailView: React.FC<
  SharedNavProps & {
    matchId: string;
    isAdmin?: boolean;
    onOpenAdmin?: () => void;
    onSaveMatchOverride?: (matchId: string, override: AdminMatchOverride) => Promise<void>;
    matchSyncEnabled?: boolean;
  }
> = ({
  matchId,
  matches,
  clubs,
  players,
  navigate,
  isAdmin = false,
  onOpenAdmin,
  onSaveMatchOverride,
  matchSyncEnabled = true,
}) => {
  const [activeTab, setActiveTab] = useState<
    'Lineups' | 'Statistics' | 'Ratings' | 'Table' | 'VOD'
  >('Lineups');
  const [copiedLink, setCopiedLink] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<MatchEditorTab>('home');

  const match = matches.find((m) => m.id === matchId);
  if (!match) {
    return (
      <div className="max-w-[900px] mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="text-xl font-bold text-white">Match not found</h1>
        <button
          type="button"
          onClick={() => navigate('/matches')}
          className="px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
        >
          Back to Match Centre
        </button>
      </div>
    );
  }

  const homeClub = clubs.find((c) => c.id === match.homeClubId);
  const awayClub = clubs.find((c) => c.id === match.awayClubId);

  const { home: homeLineup, away: awayLineup } = getMatchLineups(match);
  const homeAvg = computeTeamAverageRating(homeLineup);
  const awayAvg = computeTeamAverageRating(awayLineup);
  const homePitchNodes = getPitchCoordinates(homeLineup, 'home');
  const awayPitchNodes = getPitchCoordinates(awayLineup, 'away');

  const scorers = [...homeLineup, ...awayLineup].filter((p) => p.goals > 0);
  const motmWinner = [...homeLineup, ...awayLineup].find((p) => p.isMotm);

  // Adjacent fixtures in same competition for Previous/Next strip
  const compMatches = matches.filter((m) => m.competition === match.competition);
  const curIdx = compMatches.findIndex((m) => m.id === match.id);
  const prevMatch = curIdx > 0 ? compMatches[curIdx - 1] : null;
  const nextMatch = curIdx >= 0 && curIdx < compMatches.length - 1 ? compMatches[curIdx + 1] : null;

  const homeGoalsStat = homeLineup.reduce((s, p) => s + p.goals, 0);
  const awayGoalsStat = awayLineup.reduce((s, p) => s + p.goals, 0);
  const homeAssistsStat = homeLineup.reduce((s, p) => s + p.assists, 0);
  const awayAssistsStat = awayLineup.reduce((s, p) => s + p.assists, 0);
  const homeMotmStat = homeLineup.filter((p) => p.isMotm).length;
  const awayMotmStat = awayLineup.filter((p) => p.isMotm).length;
  const homeCsStat = homeLineup.reduce((s, p) => s + p.cleanSheets, 0);
  const awayCsStat = awayLineup.reduce((s, p) => s + p.cleanSheets, 0);

  const ds = match.detailedStats;
  const hasDetailedStats = Boolean(
    ds &&
      (ds.possessionHome !== undefined ||
        ds.shotsHome !== undefined ||
        ds.shotsOnTargetHome !== undefined ||
        ds.passesHome !== undefined ||
        ds.tacklesHome !== undefined ||
        ds.savesHome !== undefined)
  );

  const standingsRows = computeLeagueStandings(clubs, match.competition);

  const handleCopyLink = () => {
    try {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const openEditor = (tab: MatchEditorTab) => {
    setEditorTab(tab);
    setEditorOpen(true);
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Breadcrumb + Back */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="hover:text-white cursor-pointer"
          >
            Matches
          </button>
          <span>›</span>
          <span className="text-zinc-200 font-medium">Match</span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/matches')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>

      {/* Hero Scoreboard Card */}
      <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-6 sm:p-8 space-y-5 shadow-xl">
        <div className="grid grid-cols-3 items-center gap-3 sm:gap-6">
          {/* Home Club */}
          <button
            type="button"
            onClick={() => navigate(`/club/${match.homeClubId}`)}
            className="flex flex-col sm:flex-row items-center justify-end gap-2.5 sm:gap-3 text-center sm:text-right group cursor-pointer"
          >
            <span className="font-extrabold text-sm sm:text-xl text-white group-hover:text-zinc-300 order-2 sm:order-1">
              {match.homeClubName}
            </span>
            <div className="order-1 sm:order-2 shrink-0">
              <ClubCrest club={homeClub} clubName={match.homeClubName} size="lg" />
            </div>
          </button>

          {/* Score */}
          <div className="text-center space-y-1">
            <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {match.status === 'UPCOMING'
                ? 'VS'
                : `${match.homeScore} - ${match.awayScore}`}
            </div>
            <div
              className={`text-[11px] font-bold uppercase tracking-wider ${
                match.status === 'LIVE'
                  ? 'text-emerald-400'
                  : match.status === 'UPCOMING'
                  ? 'text-zinc-200'
                  : 'text-zinc-400'
              }`}
            >
              {match.status === 'FT'
                ? 'Full time'
                : match.status === 'LIVE'
                ? `Live ${match.minuteLabel ?? ''}`
                : 'Upcoming'}
            </div>
          </div>

          {/* Away Club */}
          <button
            type="button"
            onClick={() => navigate(`/club/${match.awayClubId}`)}
            className="flex flex-col sm:flex-row items-center justify-start gap-2.5 sm:gap-3 text-center sm:text-left group cursor-pointer"
          >
            <div className="shrink-0">
              <ClubCrest club={awayClub} clubName={match.awayClubName} size="lg" />
            </div>
            <span className="font-extrabold text-sm sm:text-xl text-white group-hover:text-zinc-300">
              {match.awayClubName}
            </span>
          </button>
        </div>

        {/* Scorers & MOTM summary */}
        {(scorers.length > 0 || motmWinner) && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-zinc-200">
            {scorers.map((s) => (
              <button
                key={`sc-${s.playerId}`}
                type="button"
                onClick={() => navigate(`/player/${s.playerId}`)}
                className="inline-flex items-center gap-1 hover:text-white hover:underline font-medium cursor-pointer"
              >
                <span>{s.username}</span>
                <span>⚽</span>
                {s.goals > 1 && <span className="text-[10px] text-zinc-400">×{s.goals}</span>}
              </button>
            ))}
            {motmWinner && (
              <button
                type="button"
                onClick={() => navigate(`/player/${motmWinner.playerId}`)}
                className="inline-flex items-center gap-1 text-amber-300 hover:underline font-medium cursor-pointer"
              >
                <span>🏆</span>
                <span>MOTM: {motmWinner.username}</span>
              </button>
            )}
          </div>
        )}

        {/* Meta strip */}
        <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
          <span>{match.dateLabel}</span>
          <span className="text-zinc-600">|</span>
          <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium">
            <CompetitionLogo competition={match.competition} size="xs" />
            <span>{match.competition}, {match.stage}</span>
          </span>
          <span className="text-zinc-600">|</span>
          <span>Season {match.season.replace(/^S/i, '')}</span>
        </div>
      </div>

      {/* Match Note + Previous/Next Strip */}
      {match.note && (
        <p className="text-[11px] text-zinc-400 px-1">{match.note}</p>
      )}

      {(prevMatch || nextMatch) && (
        <nav
          aria-label="Previous and next competition matches"
          className="flex flex-wrap items-center justify-between gap-3 text-[11px] px-1"
        >
          <div>
            {prevMatch && (
              <button
                type="button"
                onClick={() => navigate(`/match/${prevMatch.id}`)}
                className="text-left hover:text-white text-zinc-400 cursor-pointer"
              >
                <div className="uppercase tracking-wider text-[10px]">Previous match</div>
                <div className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 mt-0.5">
                  <ClubCrest clubs={clubs} clubName={prevMatch.homeClubName} size="xs" />
                  <span>{prevMatch.homeClubName}</span>
                  <span className="font-mono-num text-zinc-400">
                    {prevMatch.status === 'UPCOMING'
                      ? 'vs'
                      : `${prevMatch.homeScore}-${prevMatch.awayScore}`}
                  </span>
                  <span>{prevMatch.awayClubName}</span>
                  <ClubCrest clubs={clubs} clubName={prevMatch.awayClubName} size="xs" />
                </div>
              </button>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            <CompetitionLogo competition={match.competition} size="xs" />
            <span>{match.competition} {match.season}</span>
          </div>
          <div className="text-right">
            {nextMatch && (
              <button
                type="button"
                onClick={() => navigate(`/match/${nextMatch.id}`)}
                className="text-right hover:text-white text-zinc-400 cursor-pointer"
              >
                <div className="uppercase tracking-wider text-[10px]">Next match</div>
                <div className="inline-flex items-center gap-1.5 font-semibold text-zinc-200 mt-0.5">
                  <ClubCrest clubs={clubs} clubName={nextMatch.homeClubName} size="xs" />
                  <span>{nextMatch.homeClubName}</span>
                  <span className="font-mono-num text-zinc-400">
                    {nextMatch.status === 'UPCOMING'
                      ? 'vs'
                      : `${nextMatch.homeScore}-${nextMatch.awayScore}`}
                  </span>
                  <span>{nextMatch.awayClubName}</span>
                  <ClubCrest clubs={clubs} clubName={nextMatch.awayClubName} size="xs" />
                </div>
              </button>
            )}
          </div>
        </nav>
      )}

      {/* Centered Action Strip (Copy Link + Admin Edit) */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#131316] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? 'Link copied' : 'Copy link'}</span>
        </button>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => openEditor('home')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] shadow cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Lineups &amp; Ratings</span>
          </button>
        ) : onOpenAdmin ? (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#131316] hover:bg-[#1B1B1F] border border-white/15 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-white" />
            <span>Admin: Edit Lineups</span>
          </button>
        ) : null}
      </div>

      {/* Match Tabs */}
      <div className="flex items-center justify-center sm:justify-start gap-8 border-b border-white/[0.08] overflow-x-auto text-xs font-semibold">
        {(['Lineups', 'Statistics', 'Ratings', 'Table', 'VOD'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActiveTab(t)}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === t
                ? 'text-white border-white'
                : 'text-zinc-400 border-transparent hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* TAB 1: LINEUPS PITCH */}
      {activeTab === 'Lineups' && (
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] overflow-hidden shadow-xl">
          {/* Team Average Header Bar */}
          <div className="px-4 sm:px-5 py-3 bg-[#0D0D0F] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ClubCrest club={homeClub} clubName={match.homeClubName} size="sm" />
              <span className="text-xs sm:text-sm font-bold text-white">
                {match.homeClubName}
              </span>
              <span
                className={`font-mono-num text-xs font-extrabold px-2 py-0.5 rounded ${
                  homeAvg !== null
                    ? `${getRatingTone(homeAvg).bgClass} ${getRatingTone(homeAvg).textClass}`
                    : 'bg-[#18181B] text-zinc-400'
                }`}
              >
                {homeAvg !== null ? homeAvg.toFixed(1) : '—'}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 hidden sm:inline">
                Team average
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 hidden sm:inline">
                Team average
              </span>
              <span
                className={`font-mono-num text-xs font-extrabold px-2 py-0.5 rounded ${
                  awayAvg !== null
                    ? `${getRatingTone(awayAvg).bgClass} ${getRatingTone(awayAvg).textClass}`
                    : 'bg-[#18181B] text-zinc-400'
                }`}
              >
                {awayAvg !== null ? awayAvg.toFixed(1) : '—'}
              </span>
              <span className="text-xs sm:text-sm font-bold text-white">
                {match.awayClubName}
              </span>
              <ClubCrest club={awayClub} clubName={match.awayClubName} size="sm" />
            </div>
          </div>

          {/* Horizontal Pitch */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[2/1] min-h-[340px] bg-[#0B0B0D] select-none overflow-hidden">
            {/* Pitch SVG Markings */}
            <svg
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Outer Boundary */}
              <rect x="20" y="20" width="960" height="460" fill="none" stroke="#27272A" strokeWidth="2" />
              {/* Halfway Line */}
              <line x1="500" y1="20" x2="500" y2="480" stroke="#27272A" strokeWidth="2" />
              {/* Center Circle & Spot */}
              <circle cx="500" cy="250" r="65" fill="none" stroke="#27272A" strokeWidth="2" />
              <circle cx="500" cy="250" r="3" fill="#3F3F46" />
              {/* Left Penalty Area & 6-yd Box */}
              <rect x="20" y="110" width="130" height="280" fill="none" stroke="#27272A" strokeWidth="2" />
              <rect x="20" y="185" width="46" height="130" fill="none" stroke="#27272A" strokeWidth="2" />
              <circle cx="105" cy="250" r="3" fill="#3F3F46" />
              <path d="M 150 198 A 58 58 0 0 1 150 302" fill="none" stroke="#27272A" strokeWidth="2" />
              {/* Right Penalty Area & 6-yd Box */}
              <rect x="850" y="110" width="130" height="280" fill="none" stroke="#27272A" strokeWidth="2" />
              <rect x="934" y="185" width="46" height="130" fill="none" stroke="#27272A" strokeWidth="2" />
              <circle cx="895" cy="250" r="3" fill="#3F3F46" />
              <path d="M 850 198 A 58 58 0 0 0 850 302" fill="none" stroke="#27272A" strokeWidth="2" />
              {/* Corner Arcs */}
              <path d="M 20 34 A 14 14 0 0 0 34 20" fill="none" stroke="#27272A" strokeWidth="2" />
              <path d="M 966 20 A 14 14 0 0 0 980 34" fill="none" stroke="#27272A" strokeWidth="2" />
              <path d="M 20 466 A 14 14 0 0 1 34 480" fill="none" stroke="#27272A" strokeWidth="2" />
              <path d="M 966 480 A 14 14 0 0 1 980 466" fill="none" stroke="#27272A" strokeWidth="2" />
            </svg>

            {homePitchNodes.length === 0 && awayPitchNodes.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
                <p className="text-xs sm:text-sm text-zinc-400">
                  No lineups recorded for this match yet.
                </p>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => openEditor('home')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Add Lineups</span>
                  </button>
                ) : onOpenAdmin ? (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#131316] hover:bg-[#1B1B1F] border border-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-white" />
                    <span>Unlock Admin to Add Lineups</span>
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                {[...homePitchNodes, ...awayPitchNodes].map(({ player: node, xPercent, yPercent }) => {
                  const pObj = players.find((pl) => pl.id === node.playerId);
                  const tone = typeof node.rating === 'number' ? getRatingTone(node.rating) : null;
                  return (
                    <button
                      key={`${node.clubId}-${node.playerId}`}
                      type="button"
                      onClick={() => navigate(`/player/${node.playerId}`)}
                      style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group cursor-pointer z-10"
                      title={`${node.username}${node.position ? ` (${node.position})` : ''}`}
                    >
                      <div className="relative">
                        <div className="rounded-full ring-2 ring-white/30 group-hover:ring-white transition-all shadow-lg">
                          <PlayerAvatar player={pObj} username={node.username} size="md" />
                        </div>
                        {tone && typeof node.rating === 'number' && (
                          <span
                            className={`absolute -top-1.5 -right-2 font-mono-num text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#0B0B0D] ${tone.bgClass} ${tone.textClass} bg-[#131316]`}
                          >
                            {node.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] max-w-[92px] truncate group-hover:text-zinc-300">
                        {node.username}
                      </span>
                      <StatIconsRow p={node} compact />
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: STATISTICS */}
      {activeTab === 'Statistics' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="text-base font-extrabold text-white">Match overview</h2>
                <span className="text-xs text-zinc-400">from the official match report</span>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditor('stats')}
                  className="text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                >
                  Edit stats →
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-bold text-white">
              <div className="flex items-center gap-2">
                <ClubCrest club={homeClub} clubName={match.homeClubName} size="xs" />
                <span>{match.homeClubName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>{match.awayClubName}</span>
                <ClubCrest club={awayClub} clubName={match.awayClubName} size="xs" />
              </div>
            </div>

            <div className="space-y-3.5">
              <ComparisonStatBar
                label="Goals"
                homeVal={homeGoalsStat || match.homeScore}
                awayVal={awayGoalsStat || match.awayScore}
                homeNum={homeGoalsStat || match.homeScore}
                awayNum={awayGoalsStat || match.awayScore}
              />
              <ComparisonStatBar
                label="Assists"
                homeVal={homeAssistsStat}
                awayVal={awayAssistsStat}
                homeNum={homeAssistsStat}
                awayNum={awayAssistsStat}
              />
              <ComparisonStatBar
                label="Players recorded"
                homeVal={homeLineup.length}
                awayVal={awayLineup.length}
                homeNum={homeLineup.length}
                awayNum={awayLineup.length}
              />
              <ComparisonStatBar
                label="Man of the Match"
                homeVal={homeMotmStat}
                awayVal={awayMotmStat}
                homeNum={homeMotmStat}
                awayNum={awayMotmStat}
              />
              <ComparisonStatBar
                label="Clean sheets"
                homeVal={homeCsStat}
                awayVal={awayCsStat}
                homeNum={homeCsStat}
                awayNum={awayCsStat}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-extrabold text-white">Detailed statistics</h2>
            {!hasDetailedStats ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0D0D0F] p-8 text-center space-y-2">
                <Inbox className="w-6 h-6 text-zinc-400 mx-auto" />
                <div className="text-xs font-bold text-white">No stat sheet for this game</div>
                <p className="text-[11px] text-zinc-400">
                  Detailed match stats have not been added for this fixture yet.
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditor('stats')}
                    className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
                  >
                    Add Detailed Stats
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {ds?.possessionHome !== undefined && (
                  <ComparisonStatBar
                    label="Possession"
                    homeVal={`${ds.possessionHome}%`}
                    awayVal={`${100 - ds.possessionHome}%`}
                    homeNum={ds.possessionHome}
                    awayNum={100 - ds.possessionHome}
                  />
                )}
                {(ds?.shotsHome !== undefined || ds?.shotsAway !== undefined) && (
                  <ComparisonStatBar
                    label="Shots"
                    homeVal={ds.shotsHome ?? 0}
                    awayVal={ds.shotsAway ?? 0}
                    homeNum={ds.shotsHome ?? 0}
                    awayNum={ds.shotsAway ?? 0}
                  />
                )}
                {(ds?.shotsOnTargetHome !== undefined || ds?.shotsOnTargetAway !== undefined) && (
                  <ComparisonStatBar
                    label="Shots on target"
                    homeVal={ds.shotsOnTargetHome ?? 0}
                    awayVal={ds.shotsOnTargetAway ?? 0}
                    homeNum={ds.shotsOnTargetHome ?? 0}
                    awayNum={ds.shotsOnTargetAway ?? 0}
                  />
                )}
                {(ds?.passesHome !== undefined || ds?.passesAway !== undefined) && (
                  <ComparisonStatBar
                    label="Passes"
                    homeVal={ds.passesHome ?? 0}
                    awayVal={ds.passesAway ?? 0}
                    homeNum={ds.passesHome ?? 0}
                    awayNum={ds.passesAway ?? 0}
                  />
                )}
                {(ds?.tacklesHome !== undefined || ds?.tacklesAway !== undefined) && (
                  <ComparisonStatBar
                    label="Tackles"
                    homeVal={ds.tacklesHome ?? 0}
                    awayVal={ds.tacklesAway ?? 0}
                    homeNum={ds.tacklesHome ?? 0}
                    awayNum={ds.tacklesAway ?? 0}
                  />
                )}
                {(ds?.savesHome !== undefined || ds?.savesAway !== undefined) && (
                  <ComparisonStatBar
                    label="Saves"
                    homeVal={ds.savesHome ?? 0}
                    awayVal={ds.savesAway ?? 0}
                    homeNum={ds.savesHome ?? 0}
                    awayNum={ds.savesAway ?? 0}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RATINGS */}
      {activeTab === 'Ratings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-xl font-extrabold text-white">Player ratings</h2>
              <span className="text-xs text-zinc-400">
                The same 0 to 10 scale used across player profiles
              </span>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openEditor('home')}
                className="text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
              >
                Edit ratings →
              </button>
            )}
          </div>

          {homeLineup.length === 0 && awayLineup.length === 0 ? (
            <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-8 text-center text-xs text-zinc-400">
              No players recorded for this match yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { club: homeClub, name: match.homeClubName, list: homeLineup },
                { club: awayClub, name: match.awayClubName, list: awayLineup },
              ].map((side) => (
                <div
                  key={side.name}
                  className="rounded-2xl bg-[#131316] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]"
                >
                  <div className="px-4 py-2.5 bg-[#0D0D0F] flex items-center gap-2 text-xs font-bold text-white">
                    <ClubCrest club={side.club} clubName={side.name} size="xs" />
                    <span>{side.name}</span>
                  </div>
                  {side.list.length === 0 ? (
                    <div className="p-4 text-xs text-zinc-400">No players recorded.</div>
                  ) : (
                    side.list.map((r) => {
                      const p = players.find((pl) => pl.id === r.playerId);
                      const tone = typeof r.rating === 'number' ? getRatingTone(r.rating) : null;
                      return (
                        <button
                          key={`${side.name}-${r.playerId}`}
                          type="button"
                          onClick={() => navigate(`/player/${r.playerId}`)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PlayerAvatar player={p} username={r.username} size="sm" />
                            <span className="text-xs font-bold text-white truncate">
                              {r.username}
                            </span>
                            {r.position && (
                              <span className="text-[10px] font-semibold text-zinc-400">
                                {r.position}
                              </span>
                            )}
                            <StatIconsRow p={r} />
                          </div>
                          {tone && typeof r.rating === 'number' ? (
                            <span
                              className={`font-mono-num text-xs font-extrabold px-2 py-0.5 rounded shrink-0 ${tone.bgClass} ${tone.textClass}`}
                            >
                              {r.rating.toFixed(1)}
                            </span>
                          ) : (
                            <span className="font-mono-num text-xs font-semibold text-zinc-500 shrink-0">
                              —
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TABLE */}
      {activeTab === 'Table' && (
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#0D0D0F] border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white inline-flex items-center gap-2">
              <CompetitionLogo competition={match.competition} size="sm" />
              <span>{match.competition} Standings</span>
            </h2>
            <span className="text-[11px] text-zinc-400">{match.season}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0D0D0F] text-zinc-400 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-4 w-10">#</th>
                  <th className="py-2.5 px-4">Club</th>
                  <th className="py-2.5 px-3 text-right">MP</th>
                  <th className="py-2.5 px-3 text-right">W</th>
                  <th className="py-2.5 px-3 text-right">D</th>
                  <th className="py-2.5 px-3 text-right">L</th>
                  <th className="py-2.5 px-3 text-right">GD</th>
                  <th className="py-2.5 px-4 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {standingsRows.map((row) => {
                  const isMatchTeam =
                    row.club.id === match.homeClubId || row.club.id === match.awayClubId;
                  return (
                    <tr
                      key={row.club.id}
                      className={isMatchTeam ? 'bg-white/[0.08]' : 'hover:bg-white/[0.03]'}
                    >
                      <td className="py-2.5 px-4 font-mono-num font-bold text-white">
                        {row.rank}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/club/${row.club.id}`)}
                          className="flex items-center gap-2 font-bold text-white hover:underline cursor-pointer"
                        >
                          <ClubCrest club={row.club} size="xs" />
                          <span>{row.club.name}</span>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-zinc-300">
                        {row.club.played}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-emerald-400">
                        {row.club.wins}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-zinc-300">
                        {row.club.draws}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-rose-400">
                        {row.club.losses}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num text-zinc-300">
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-extrabold text-white">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: VOD */}
      {activeTab === 'VOD' && (
        <div className="rounded-2xl bg-[#131316] border border-white/[0.08] p-6 text-center space-y-3">
          {match.vodUrl ? (
            <>
              <PlayCircle className="w-8 h-8 text-white mx-auto" />
              <div className="text-sm font-bold text-white">
                Full Match Replay {match.vodDuration ? `(${match.vodDuration})` : ''}
              </div>
              <a
                href={match.vodUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B]"
              >
                <span>Watch VOD</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          ) : (
            <>
              <PlayCircle className="w-7 h-7 text-zinc-400 mx-auto" />
              <div className="text-xs font-bold text-white">No VOD uploaded yet</div>
              <p className="text-[11px] text-zinc-400">
                A replay link has not been attached to this match.
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openEditor('info')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  Attach VOD Link
                </button>
              )}
            </>
          )}
        </div>
      )}

      {isAdmin && onSaveMatchOverride && editorOpen && (
        <MatchAdminEditor
          open={editorOpen}
          initialTab={editorTab}
          match={match}
          clubs={clubs}
          players={players}
          initialSyncStats={matchSyncEnabled}
          onClose={() => setEditorOpen(false)}
          onSave={onSaveMatchOverride}
        />
      )}
    </div>
  );
};

export const LeagueTablesView: React.FC<SharedNavProps & { initialLeague?: string }> = ({
  clubs,
  competitions,
  navigate,
  initialLeague = 'Division 1',
}) => {
  const leagues = ['Division 1', 'Division 2', 'Division 3', 'All Divisions'];
  const [selectedLeague, setSelectedLeague] = useState(
    leagues.includes(initialLeague) ? initialLeague : 'Division 1'
  );
  const rows = computeLeagueStandings(clubs, selectedLeague);

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 Standings
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Division Standings
          </h1>
        </div>
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
          {leagues.map((lg) => (
            <button
              key={lg}
              type="button"
              onClick={() => setSelectedLeague(lg)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedLeague === lg
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {lg !== 'All Divisions' && <CompetitionLogo competition={lg} size="xs" />}
              <span>{lg}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#131316] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0D0D0F] text-zinc-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 w-10">#</th>
                <th className="py-3 px-4">Club</th>
                <th className="py-3 px-3 text-right">MP</th>
                <th className="py-3 px-3 text-right">W</th>
                <th className="py-3 px-3 text-right">D</th>
                <th className="py-3 px-3 text-right">L</th>
                <th className="py-3 px-3 text-right">GF</th>
                <th className="py-3 px-3 text-right">GA</th>
                <th className="py-3 px-3 text-right">GD</th>
                <th className="py-3 px-3 text-right">Form</th>
                <th className="py-3 px-4 text-right">Pts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {rows.map((row) => (
                <tr key={row.club.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-mono-num font-bold text-white">
                    {row.rank}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/club/${row.club.id}`)}
                      className="flex items-center gap-2.5 font-bold text-white hover:underline cursor-pointer"
                    >
                      <ClubCrest club={row.club} size="sm" />
                      <span>{row.club.name}</span>
                      <span className="text-[11px] font-normal text-zinc-400">
                        · {row.club.division}
                      </span>
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-zinc-300">
                    {row.club.played} / {row.club.maxMatches}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-white">{row.club.wins}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-zinc-300">{row.club.draws}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-zinc-300">{row.club.losses}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-zinc-300">{row.club.gf}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-zinc-300">{row.club.ga}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-white">
                    {row.gd > 0 ? `+${row.gd}` : row.gd}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    <span
                      className={
                        row.club.form[0] === 'W'
                          ? 'text-emerald-400 font-bold'
                          : row.club.form[0] === 'D'
                          ? 'text-amber-400 font-bold'
                          : row.club.form[0] === 'L'
                          ? 'text-rose-400 font-bold'
                          : 'text-zinc-400'
                      }
                    >
                      {row.club.form.length > 0 ? row.club.form.join(' ') : '–'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num font-extrabold text-white">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {competitions.slice(3, 6).map((comp) => (
          <button
            key={comp.slug}
            type="button"
            onClick={() => navigate(`/competition/${comp.slug}`)}
            className="rounded-xl bg-[#131316] border border-white/[0.08] p-4 text-left hover:border-white/25 cursor-pointer flex items-center gap-3.5"
          >
            <div className="w-12 h-12 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-center shrink-0 p-1.5">
              <CompetitionLogo competition={`${comp.slug} ${comp.name}`} size="lg" variant="full" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-bold text-zinc-400 uppercase">{comp.season} Knockouts</div>
              <div className="text-sm font-bold text-white truncate">{comp.name}</div>
              <div className="text-xs text-zinc-300">View bracket →</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const KnockoutsView: React.FC<
  SharedNavProps & { initialCup?: 'UCL' | 'UEL' | 'UECL'; liveBrackets?: CupBracketsMap }
> = ({ clubs, matches, navigate, initialCup = 'UCL', liveBrackets }) => {
  const [cup, setCup] = useState<'UCL' | 'UEL' | 'UECL'>(initialCup);

  useEffect(() => {
    setCup(initialCup);
  }, [initialCup]);

  const fallbackMeta: Record<'UCL' | 'UEL' | 'UECL', { title: string; subtitle: string }> = {
    UCL: {
      title: 'Champions League Knockouts · S11',
      subtitle: 'Top Division 1 contenders seeded live from the Google Sheet.',
    },
    UEL: {
      title: 'Europa League Knockouts · S11',
      subtitle: 'Division 2 qualifiers seeded live from the Google Sheet.',
    },
    UECL: {
      title: 'Conference League Knockouts · S11',
      subtitle: 'Division 3 qualifiers seeded live from the Google Sheet.',
    },
  };

  const liveCupBracket = liveBrackets?.[cup];
  const cupFixtures = matches.filter((m) => m.competition.toUpperCase() === cup);

  const active = {
    title: fallbackMeta[cup].title,
    subtitle: fallbackMeta[cup].subtitle,
    round1: liveCupBracket?.round1 ?? [
      { home: 'TBD', hs: null, away: 'TBD', as: null, note: 'Round 1 · 3rd vs 4th' },
    ],
    sf: liveCupBracket?.sf ?? [
      { home: 'TBD', hs: null, away: 'TBD', as: null, note: 'Semi-Final · 2nd vs R1 Winner' },
    ],
    final: liveCupBracket?.final ?? {
      home: 'TBD',
      hs: null,
      away: 'TBD',
      as: null,
      note: `${cup} S11 Final · 1st vs SF Winner`,
    },
  };

  const TieCard: React.FC<{ tie: BracketTie }> = ({ tie }) => {
    const hc =
      tie.home !== 'TBD'
        ? clubs.find((c) => c.name.toLowerCase() === tie.home.toLowerCase())
        : undefined;
    const ac =
      tie.away !== 'TBD'
        ? clubs.find((c) => c.name.toLowerCase() === tie.away.toLowerCase())
        : undefined;
    return (
      <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-3.5 space-y-2">
        <div className="text-[10px] font-bold text-zinc-300 uppercase tracking-wider">{tie.note}</div>
        <div className="flex items-center justify-between text-xs">
          {hc ? (
            <button
              type="button"
              onClick={() => navigate(`/club/${hc.id}`)}
              className="flex items-center gap-2 min-w-0 hover:underline cursor-pointer"
            >
              <ClubCrest club={hc} clubName={tie.home} size="xs" />
              <span className="font-semibold text-white truncate">{tie.home}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <ClubCrest club={hc} clubName={tie.home} size="xs" />
              <span className="font-semibold text-zinc-300 truncate">{tie.home}</span>
            </div>
          )}
          <span className="font-mono-num font-bold text-white">{tie.hs ?? '–'}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          {ac ? (
            <button
              type="button"
              onClick={() => navigate(`/club/${ac.id}`)}
              className="flex items-center gap-2 min-w-0 hover:underline cursor-pointer"
            >
              <ClubCrest club={ac} clubName={tie.away} size="xs" />
              <span className="font-semibold text-white truncate">{tie.away}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <ClubCrest club={ac} clubName={tie.away} size="xs" />
              <span className="font-semibold text-zinc-300 truncate">{tie.away}</span>
            </div>
          )}
          <span className="font-mono-num font-bold text-white">{tie.as ?? '–'}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0D0D0F] border border-white/10 flex items-center justify-center shrink-0 p-2">
            <CompetitionLogo competition={cup} size="xl" variant="full" />
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
              ROFI26 Season 11 · Cup Brackets
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
              {active.title}
            </h1>
            <p className="text-xs text-zinc-400 mt-1">{active.subtitle}</p>
          </div>
        </div>
        <div className="flex gap-1 p-1 rounded-xl bg-[#0D0D0F] border border-white/[0.08]">
          {(['UCL', 'UEL', 'UECL'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setCup(k)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                cup === k ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded ${
                  cup === k ? 'bg-[#09090B] p-0.5' : ''
                }`}
              >
                <CompetitionLogo competition={k} size="xs" variant="icon" />
              </span>
              <span>{k}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Round 1
          </h2>
          {active.round1.map((t, idx) => (
            <TieCard key={idx} tie={t} />
          ))}
        </div>
        <div className="space-y-3 md:mt-6">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Semi-Final</h2>
          {active.sf.map((t, idx) => (
            <TieCard key={idx} tie={t} />
          ))}
        </div>
        <div className="space-y-3 md:mt-12">
          <h2 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <CompetitionLogo competition={cup} size="sm" variant="icon" />
            <span>Final</span>
          </h2>
          <TieCard tie={active.final} />
          <div className="rounded-xl bg-[#131316] border border-white/[0.08] p-3.5 space-y-2 text-xs">
            <div className="text-[10px] font-bold text-zinc-400 uppercase">Super Cups · S11</div>
            <div className="flex items-center justify-between text-zinc-200">
              <span className="inline-flex items-center gap-1.5">
                <CompetitionLogo competition="UCL" size="xs" variant="icon" />
                <CompetitionLogo competition="UEL" size="xs" variant="icon" />
                <span>RECOPA (UCL vs UEL)</span>
              </span>
              <span className="text-white font-semibold">TBD</span>
            </div>
            <div className="flex items-center justify-between text-zinc-200">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-zinc-300" />
                <span>ROFI CUP (D1 vs D2/D3)</span>
              </span>
              <span className="text-white font-semibold">TBD</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="w-full py-2 rounded-lg bg-[#0D0D0F] hover:bg-[#1B1B1F] border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            View GW1–GW7 fixtures →
          </button>
        </div>
      </div>

      {cupFixtures.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-white/[0.08]">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            {cup} Fixtures &amp; Results ({cupFixtures.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {cupFixtures.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => navigate(`/match/${m.id}`)}
                className="rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/25 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0 flex items-center gap-2 text-xs font-semibold text-white">
                  <ClubCrest clubs={clubs} clubName={m.homeClubName} size="xs" />
                  <span className="truncate">{m.homeClubName}</span>
                  <span className="font-mono-num text-zinc-300 shrink-0">
                    {m.status === 'UPCOMING' ? 'vs' : `${m.homeScore} – ${m.awayScore}`}
                  </span>
                  <span className="truncate">{m.awayClubName}</span>
                  <ClubCrest clubs={clubs} clubName={m.awayClubName} size="xs" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 shrink-0">
                  {m.stage}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const CompetitionsView: React.FC<
  SharedNavProps & {
    slug?: string;
    isAdmin?: boolean;
    liveBrackets?: CupBracketsMap;
    onOpenAdminStudio?: (tab: 'site' | 'competitions' | 'clubs') => void;
  }
> = ({
  competitions,
  clubs,
  matches,
  navigate,
  slug,
  isAdmin = false,
  liveBrackets,
  onOpenAdminStudio,
}) => {
  if (slug) {
    const comp = competitions.find((c) => c.slug === slug) ?? competitions[0];
    const hasLeagueTable = ['Division 1', 'Division 2', 'Division 3'].includes(comp.name);
    if (hasLeagueTable) {
      return (
        <LeagueTablesView
          clubs={clubs}
          players={[]}
          matches={matches}
          competitions={competitions}
          navigate={navigate}
          initialLeague={comp.name}
        />
      );
    }
    const lowered = `${comp.slug} ${comp.name}`.toLowerCase();
    const initialCup: 'UCL' | 'UEL' | 'UECL' = lowered.includes('uecl') || lowered.includes('conference')
      ? 'UECL'
      : lowered.includes('uel') || lowered.includes('europa')
      ? 'UEL'
      : 'UCL';
    return (
      <KnockoutsView
        clubs={clubs}
        players={[]}
        matches={matches}
        competitions={competitions}
        navigate={navigate}
        initialCup={initialCup}
        liveBrackets={liveBrackets}
      />
    );
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-white/[0.08] pb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
            ROFI26 Season 11 Directory
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Every ROFI S11 Competition
          </h1>
        </div>
        {isAdmin && onOpenAdminStudio && (
          <button
            type="button"
            onClick={() => onOpenAdminStudio('competitions')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Logos</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {competitions.map((comp) => {
          const leaderClubObj = findClubByName(clubs, comp.leaderClub);
          const isDivision = ['division-1', 'division-2', 'division-3'].includes(comp.slug);
          return (
            <button
              key={comp.slug}
              type="button"
              onClick={() => navigate(`/competition/${comp.slug}`)}
              className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/25 p-5 text-left transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{comp.category}</span>
                <span className="font-mono-num font-bold text-white">{comp.season}</span>
              </div>
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-center shrink-0 overflow-hidden ${
                    isDivision ? 'p-0' : 'p-1.5'
                  }`}
                >
                  <CompetitionLogo
                    competition={`${comp.slug} ${comp.name}`}
                    size={isDivision ? 'xl' : 'lg'}
                    variant="full"
                  />
                </div>
                <div className="text-lg font-extrabold text-white leading-tight">{comp.name}</div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-300 flex-wrap">
                <span>{comp.teamsCount} clubs · Leader:</span>
                {leaderClubObj && <ClubCrest club={leaderClubObj} size="xs" />}
                <span className="text-white font-semibold">{comp.leaderClub}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const VodsView: React.FC<SharedNavProps> = ({ matches, clubs, navigate }) => {
  const vodMatches = matches.filter((m) => m.vodDuration || m.status === 'FT');

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="border-b border-white/[0.08] pb-4">
        <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
          ROFI26 Season 11 · Played Matches
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
          GW1 Match Reports &amp; VODs
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {vodMatches.map((m) => {
          const hc = clubs.find((c) => c.id === m.homeClubId);
          const ac = clubs.find((c) => c.id === m.awayClubId);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => navigate(`/match/${m.id}`)}
              className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/30 overflow-hidden text-left transition-colors cursor-pointer group"
            >
              <div className="h-32 bg-gradient-to-br from-[#18181B] to-[#0D0D0F] p-4 flex flex-col justify-between relative">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 text-zinc-200 font-semibold">
                    <CompetitionLogo competition={m.competition} size="xs" />
                    <span>{m.competition}</span>
                  </span>
                  <span className="font-mono-num text-white bg-black/50 px-2 py-0.5 rounded">
                    {m.stage} · FT
                  </span>
                </div>
                <div className="flex items-center justify-center gap-4">
                  <ClubCrest club={hc} clubName={m.homeClubName} size="lg" />
                  <span className="font-mono-num text-xl font-extrabold text-white">
                    {m.homeScore} – {m.awayScore}
                  </span>
                  <ClubCrest club={ac} clubName={m.awayClubName} size="lg" />
                </div>
              </div>
              <div className="p-4 space-y-1">
                <div className="text-sm font-bold text-white group-hover:text-zinc-300 truncate">
                  {m.homeClubName} vs {m.awayClubName}
                </div>
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" />
                  <span>
                    {m.stage} · {m.ratings.length} logged performances
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
