import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BENTO_IMAGES } from '../data/prsData';
import { ActivityItem, AdminSiteSettings, Club, Player } from '../types/prs';
import { filterActivityFeed, getClassTextColor, getRatingTone, isGoalkeeper, rankPlayers } from '../utils/prsLogic';
import { ClubCrest, CompetitionLogo, PlayerAvatar } from './VisualBadges';

const ACRONYM_WORDS = new Set(['FC', 'AC', 'AS', 'SS', 'PSG', 'OM', 'CF', 'SC', 'RB']);

function formatClubDisplay(name?: string): string {
  if (!name) return '';
  return name
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (ACRONYM_WORDS.has(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function formatFixtureDisplay(fixture?: string): string {
  if (!fixture) return '';
  return fixture
    .split(/\s+/)
    .map((word) => {
      if (/^\d+$/.test(word) || word === '–' || word === '-' || word === 'vs') return word;
      const upper = word.toUpperCase();
      if (ACRONYM_WORDS.has(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

function parseActivitySummary(summary?: string): {
  meta?: string;
  division?: string;
  fixture?: string;
  stats?: string;
} {
  if (!summary) return {};
  const match = summary.match(/^([^:]+):\s*(.+?)(?:\s*\(([^)]+)\))?$/);
  if (!match) return { fixture: formatFixtureDisplay(summary) };
  const meta = match[1].trim();
  const division = meta.split('·')[0]?.trim();
  return {
    meta,
    division,
    fixture: formatFixtureDisplay(match[2].trim()),
    stats: match[3]
      ? match[3]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .join(' · ')
      : undefined,
  };
}

interface HomeViewProps {
  players: Player[];
  clubs: Club[];
  activity: ActivityItem[];
  followedIds: string[];
  siteSettings?: AdminSiteSettings;
  navigate: (route: string) => void;
}

const BentoImageWithFallback: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (errored || !src) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#1B1B1F] via-[#131316] to-[#0D0D0F] ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};

export const HomeView: React.FC<HomeViewProps> = ({
  players,
  clubs,
  activity,
  followedIds,
  siteSettings,
  navigate,
}) => {
  const [activityMode, setActivityMode] = useState<'following' | 'global'>('global');
  const [showAllActivity, setShowAllActivity] = useState(false);

  const top10 = rankPlayers(players, 'prsScore').slice(0, 10);
  const leftCol = top10.slice(0, 5);
  const rightCol = top10.slice(5, 10);
  const visibleActivity = filterActivityFeed(
    activity.filter((a) => a.type !== 'transfer'),
    activityMode,
    followedIds
  );
  const ACTIVITY_PREVIEW_LIMIT = 8;
  const displayedActivity = showAllActivity
    ? visibleActivity
    : visibleActivity.slice(0, ACTIVITY_PREVIEW_LIMIT);

  const heroEyebrow = siteSettings?.heroEyebrow || 'ROFI26 · Season 11 Club Hub';
  const heroTitle = siteSettings?.heroTitle || 'Match Centre';
  const heroSubtitle =
    siteSettings?.heroSubtitle ||
    'GW1–GW7 fixtures, division results, full lineups and matchday stat breakdowns.';
  const imgMatchCentre = siteSettings?.bentoImages?.matchCentre || BENTO_IMAGES.matchCentre;
  const imgPlayers = siteSettings?.bentoImages?.players || BENTO_IMAGES.players;
  const imgTeams = siteSettings?.bentoImages?.teams || BENTO_IMAGES.teams;
  const imgCompetitions = siteSettings?.bentoImages?.competitions || BENTO_IMAGES.transferHub;
  const imgRecords = siteSettings?.bentoImages?.records || BENTO_IMAGES.records;
  const bentoFilter = siteSettings?.bentoGrayscale === true ? 'grayscale ' : '';

  const renderTopRow = (player: Player, rank: number) => {
    const club = clubs.find((c) => c.id === player.clubId);
    return (
      <button
        key={player.id}
        type="button"
        onClick={() => navigate(`/player/${player.id}`)}
        className="w-full flex items-center justify-between gap-3 py-2.5 px-3 rounded-lg hover:bg-white/[0.04] transition-colors text-left cursor-pointer group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono-num text-xs font-bold text-zinc-300 w-4 text-right shrink-0">
            {rank}
          </span>
          <PlayerAvatar player={player} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-bold text-zinc-100 group-hover:text-white truncate">
                {player.username}
              </span>
              {isGoalkeeper(player) && (
                <span className="px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-400/40 text-teal-300 text-[9px] font-extrabold leading-none shrink-0">
                  GK
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 truncate">
              <ClubCrest club={club} clubName={player.clubName} size="xs" />
              <span className="truncate font-medium tracking-wide">{player.clubName}</span>
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono-num text-sm font-bold text-white">
            {player.avgRating !== null ? player.prsScore.toFixed(2) : '—'}
          </div>
          <div className="text-[10px] text-zinc-400">
            <span className={`font-extrabold ${getClassTextColor(player.playerClass)}`}>{player.playerClass}</span> · {player.ovr} OVR
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-7 pb-16 space-y-10">
      {/* Hidden main page H1 for accessibility parity while keeping visual layout exact */}
      <h1 className="sr-only">{siteSettings?.siteName || 'ROFI Tracker'} Season 11</h1>

      {/* Section 1: ROFI26 Season 11 Club Hub Bento Grid */}
      <section aria-labelledby="hub-heading">
        <div className="flex items-center gap-4 mb-4">
          <h2
            id="hub-heading"
            className="text-xs font-bold tracking-[0.14em] text-zinc-400 uppercase whitespace-nowrap shrink-0"
          >
            {heroEyebrow}
          </h2>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>

        {/* Top Bento Grid: Match Centre (Left featured) + Competitions / Players / Teams (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Featured Match Centre Card */}
          <a
            href="#/matches"
            onClick={(e) => {
              e.preventDefault();
              navigate('/matches');
            }}
            className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/20 bg-gradient-to-br from-[#18181B] via-[#111113] to-[#09090B] min-h-[310px] sm:min-h-[340px] flex flex-col justify-between p-6 sm:p-7 group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/35"
          >
            <div className="absolute inset-0 pointer-events-none">
              <BentoImageWithFallback
                src={imgMatchCentre}
                alt="ROFI Match Centre banner"
                className={`object-right opacity-90 ${bentoFilter}contrast-105 group-hover:scale-[1.03] transition-transform duration-300`}
              />
              <div className="absolute inset-0 bg-[#09090B]/45 sm:bg-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/90 to-[#09090B]/25 sm:via-[#09090B]/95 sm:to-transparent w-full sm:w-[76%]" />
            </div>

            <div className="relative z-10 max-w-[230px] sm:max-w-[250px] space-y-2.5 my-auto">
              <div className="text-[11px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                S11 Divisions 1–3
              </div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.04]">
                {heroTitle}
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {heroSubtitle}
              </p>
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white group-hover:bg-zinc-200 text-xs font-bold text-[#09090B] shadow-sm transition-colors whitespace-nowrap">
                  <span>View matches</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </a>

          {/* Right Column */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Competitions (Wide) */}
            <a
              href="#/competitions"
              onClick={(e) => {
                e.preventDefault();
                navigate('/competitions');
              }}
              className="sm:col-span-2 relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#131316] min-h-[164px] p-5 sm:p-6 flex flex-col justify-center group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/20"
            >
              <div className="absolute inset-0 pointer-events-none">
                <BentoImageWithFallback
                  src={imgCompetitions}
                  alt="ROFI Competitions banner"
                  className={`object-right opacity-90 ${bentoFilter}contrast-105 group-hover:scale-[1.03] transition-transform duration-300`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#131316] via-[#131316]/95 to-transparent w-[74%] sm:w-[68%]" />
              </div>
              <div className="relative z-10 max-w-[235px] space-y-1.5">
                <div className="text-[10px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                  Divisions &amp; UEFA
                </div>
                <div className="font-display text-xl font-extrabold text-white tracking-tight">
                  Competitions
                </div>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <CompetitionLogo competition="d1" size="sm" />
                  <CompetitionLogo competition="d2" size="sm" />
                  <CompetitionLogo competition="d3" size="sm" />
                  <CompetitionLogo competition="ucl" size="sm" variant="icon" />
                  <CompetitionLogo competition="uel" size="sm" />
                  <CompetitionLogo competition="uecl" size="sm" />
                </div>
              </div>
            </a>

            {/* Players Card */}
            <a
              href="#/players"
              onClick={(e) => {
                e.preventDefault();
                navigate('/players');
              }}
              className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-black min-h-[160px] p-5 flex flex-col justify-end group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/20"
            >
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-black sm:pl-6">
                <BentoImageWithFallback
                  src={imgPlayers}
                  alt="Players banner"
                  className={`!object-contain object-center opacity-100 ${bentoFilter}contrast-105 group-hover:scale-[1.04] transition-transform duration-300`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-transparent to-transparent w-[52%]" />
              </div>
              <div className="relative z-10 space-y-0.5">
                <div className="text-[10px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                  Every Player
                </div>
                <div className="font-display text-lg font-extrabold text-white tracking-tight">Players</div>
              </div>
            </a>

            {/* Teams Card */}
            <a
              href="#/teams"
              onClick={(e) => {
                e.preventDefault();
                navigate('/teams');
              }}
              className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#131316] min-h-[160px] p-5 flex flex-col justify-end group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/20"
            >
              <div className="absolute inset-0 pointer-events-none">
                <BentoImageWithFallback
                  src={imgTeams}
                  alt="Teams banner"
                  className={`object-center opacity-90 ${bentoFilter}contrast-105 group-hover:scale-[1.04] transition-transform duration-300`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/95 via-[#09090B]/40 to-transparent" />
              </div>
              <div className="relative z-10 space-y-0.5">
                <div className="text-[10px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                  Club Football
                </div>
                <div className="font-display text-lg font-extrabold text-white tracking-tight">Teams</div>
              </div>
            </a>
          </div>
        </div>

        {/* Full-Width Records Card */}
        <div className="mt-4">
          <a
            href="#/records"
            onClick={(e) => {
              e.preventDefault();
              navigate('/records');
            }}
            className="relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#131316] min-h-[144px] p-6 flex flex-col justify-center group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/20"
          >
            <div className="absolute inset-0 pointer-events-none">
              <BentoImageWithFallback
                src={imgRecords}
                alt="Golden Boot achievement trophy"
                className={`object-right opacity-90 ${bentoFilter}contrast-105 group-hover:scale-[1.03] transition-transform duration-300`}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#131316] via-[#131316]/95 to-transparent w-[74%] sm:w-[64%]" />
            </div>
            <div className="relative z-10 max-w-[340px] space-y-1">
              <div className="text-[10px] font-bold tracking-[0.12em] text-zinc-400 uppercase">
                All-Time
              </div>
              <div className="font-display text-xl font-extrabold text-white tracking-tight">Records</div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                The biggest goalscorers, assists, clean sheets, wins and most decorated ROFI names.
              </p>
            </div>
          </a>
        </div>

        {/* Official Divisions Strip (D1, D2, D3) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          {[
            { slug: 'division-1', code: 'd1', title: 'Division 1', sub: 'Top Flight · 8 Clubs' },
            { slug: 'division-2', code: 'd2', title: 'Division 2', sub: 'Second Tier · 8 Clubs' },
            { slug: 'division-3', code: 'd3', title: 'Division 3', sub: 'Third Tier · 8 Clubs' },
          ].map((div) => (
            <a
              key={div.slug}
              href={`#/competition/${div.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/competition/${div.slug}`);
              }}
              className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/25 px-5 py-4 flex items-center gap-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-center shrink-0 overflow-hidden group-hover:border-white/25 transition-colors">
                <CompetitionLogo competition={div.code} size="xl" variant="full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-extrabold text-white tracking-tight truncate">
                  {div.title}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">{div.sub}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
            </a>
          ))}
        </div>

        {/* UEFA Competitions Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
          {[
            { slug: 'ucl', code: 'UCL', title: 'Champions League', sub: 'Division 1 · S11 Knockouts' },
            { slug: 'uel', code: 'UEL', title: 'Europa League', sub: 'Division 2 · S11 Knockouts' },
            { slug: 'uecl', code: 'UECL', title: 'Conference League', sub: 'Division 3 · S11 Knockouts' },
          ].map((comp) => (
            <a
              key={comp.slug}
              href={`#/competition/${comp.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/competition/${comp.slug}`);
              }}
              className="rounded-2xl bg-[#131316] border border-white/[0.08] hover:border-white/25 px-5 py-4 flex items-center gap-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-xl bg-[#09090B] border border-white/10 flex items-center justify-center shrink-0 p-1.5 group-hover:border-white/25 transition-colors">
                <CompetitionLogo competition={comp.code} size="lg" variant="full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-sm font-extrabold text-white tracking-tight truncate">
                  {comp.title}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">{comp.sub}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Section 2: Top 10 Players Card */}
      <section
        aria-labelledby="top10-heading"
        className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-white/[0.06]">
          <div>
            <div className="text-[11px] font-bold tracking-[0.1em] text-zinc-400 uppercase">
              ROFI26 S11 · Live
            </div>
            <h2
              id="top10-heading"
              className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5"
            >
              Top 10 players
            </h2>
          </div>
          <a
            href="#/live"
            onClick={(e) => {
              e.preventDefault();
              navigate('/live');
            }}
            className="text-xs font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            <span>View full ranking</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 mt-3 divide-y md:divide-y-0 divide-white/[0.05]">
          <div className="divide-y divide-white/[0.05]">
            {leftCol.map((p, idx) => renderTopRow(p, idx + 1))}
          </div>
          <div className="divide-y divide-white/[0.05]">
            {rightCol.map((p, idx) => renderTopRow(p, idx + 6))}
          </div>
        </div>
      </section>

      {/* Section 3: Activity Feed */}
      <section
        aria-labelledby="activity-heading"
        className="rounded-2xl bg-[#131316] border border-white/[0.08] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-white/[0.06]">
          <div>
            <div className="text-[11px] font-bold tracking-[0.1em] text-zinc-400 uppercase">
              ROFI26 S11 · Feed
            </div>
            <h2
              id="activity-heading"
              className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mt-0.5"
            >
              Activity
            </h2>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0D0D0F] border border-white/[0.08]"
            role="tablist"
            aria-label="Filter activity feed"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activityMode === 'following'}
              onClick={() => setActivityMode('following')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activityMode === 'following'
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Following
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activityMode === 'global'}
              onClick={() => setActivityMode('global')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activityMode === 'global'
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Global
            </button>
          </div>
        </div>

        {visibleActivity.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-white">
              No activity from followed players yet
            </p>
            <p className="text-xs text-zinc-400">
              Follow players or clubs on their profiles, or switch back to Global activity.
            </p>
            <button
              type="button"
              onClick={() => setActivityMode('global')}
              className="mt-2 px-4 py-1.5 rounded-lg bg-white text-xs font-bold text-[#09090B] hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              Show Global feed
            </button>
          </div>
        ) : (
          <div className="mt-1 divide-y divide-white/[0.05]">
            {displayedActivity.map((item) => {
              const actor = players.find((p) => p.id === item.actorId);
              const club = item.clubId ? clubs.find((c) => c.id === item.clubId) : undefined;
              const ratingTone =
                typeof item.rating === 'number' ? getRatingTone(item.rating) : null;
              const parsed = parseActivitySummary(item.matchSummary);
              const clubDisplay = formatClubDisplay(club?.name || item.clubName);
              const isMotm = Boolean(parsed.stats && /\bMOTM\b/i.test(parsed.stats));
              const hasGwInRight = !ratingTone && Boolean(item.timeAgo);
              const metaLine = hasGwInRight ? parsed.division : parsed.meta || item.timeAgo;

              if (item.type === 'comment') {
                return (
                  <div
                    key={item.id}
                    className="py-3.5 px-2 sm:px-3 flex items-start justify-between gap-4 rounded-lg hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => navigate(`/player/${item.actorId}`)}
                        className="shrink-0 cursor-pointer mt-0.5"
                        aria-label={`View ${item.actorName} profile`}
                      >
                        <PlayerAvatar player={actor} username={item.actorName} size="md" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                          <button
                            type="button"
                            onClick={() => navigate(`/player/${item.actorId}`)}
                            className="font-bold text-white hover:underline cursor-pointer"
                          >
                            {item.actorName}
                          </button>
                          <span className="text-xs text-zinc-400">commented on</span>
                          <button
                            type="button"
                            onClick={() =>
                              item.targetId && navigate(`/player/${item.targetId}`)
                            }
                            className="font-semibold text-zinc-200 hover:text-white hover:underline cursor-pointer"
                          >
                            {item.targetName}
                          </button>
                        </div>
                        {item.body && (
                          <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                            {item.body}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right pt-0.5">
                      <div className="text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                        {item.timeAgo}
                      </div>
                      <div className="text-[10px] text-zinc-500 whitespace-nowrap mt-0.5">
                        Profile note
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="py-3.5 px-2 sm:px-3 flex items-center justify-between gap-4 rounded-lg hover:bg-white/[0.03] transition-colors group"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/player/${item.actorId}`)}
                      className="shrink-0 cursor-pointer"
                      aria-label={`View ${item.actorName} profile`}
                    >
                      <PlayerAvatar player={actor} username={item.actorName} size="md" />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1 sm:space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/player/${item.actorId}`)}
                          className="text-sm font-bold text-white hover:underline truncate cursor-pointer"
                        >
                          {item.actorName}
                        </button>
                        {item.clubId && clubDisplay && (
                          <button
                            type="button"
                            onClick={() => navigate(`/club/${item.clubId}`)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                          >
                            <span className="text-zinc-600 hidden sm:inline" aria-hidden="true">
                              ·
                            </span>
                            <ClubCrest club={club} clubName={item.clubName} size="xs" />
                            <span className="truncate">{clubDisplay}</span>
                          </button>
                        )}
                        {metaLine && (
                          <span className="text-[11px] text-zinc-500 whitespace-nowrap hidden sm:inline">
                            <span className="text-zinc-600 mr-2" aria-hidden="true">
                              ·
                            </span>
                            {metaLine}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 text-xs">
                        {parsed.fixture && item.matchId ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/match/${item.matchId}`)}
                            className="text-zinc-400 hover:text-white transition-colors text-left cursor-pointer"
                          >
                            {parsed.fixture}
                          </button>
                        ) : (
                          <span className="text-zinc-400">
                            {item.mention ? 'Team of the Week mention' : 'Match appearance'}
                          </span>
                        )}
                        {parsed.stats && (
                          <span className="font-mono-num text-[11px] font-semibold text-zinc-300">
                            <span className="text-zinc-600 mr-2 hidden sm:inline" aria-hidden="true">
                              ·
                            </span>
                            {parsed.stats}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-3 text-right">
                    {ratingTone && typeof item.rating === 'number' ? (
                      <div>
                        <div className={`font-mono-num text-base sm:text-lg font-bold leading-none ${ratingTone.textClass}`}>
                          {item.rating.toFixed(1)}
                        </div>
                        <div className="text-[10px] text-zinc-500 whitespace-nowrap mt-1">
                          {isMotm ? 'MOTM' : item.mention ? 'TOTW' : 'Rating'}
                        </div>
                      </div>
                    ) : (
                      <div className="text-right">
                        <div className="text-[11px] font-medium text-zinc-400 whitespace-nowrap">
                          {item.timeAgo}
                        </div>
                        {isMotm && (
                          <div className="text-[10px] text-zinc-300 whitespace-nowrap mt-0.5">
                            MOTM
                          </div>
                        )}
                      </div>
                    )}
                    {item.matchId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/match/${item.matchId}`)}
                        aria-label={`Open match for ${item.actorName}`}
                        className="hidden sm:inline-flex items-center justify-center w-7 h-7 rounded-md text-zinc-500 group-hover:text-white group-hover:bg-white/[0.06] transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {visibleActivity.length > ACTIVITY_PREVIEW_LIMIT && (
              <div className="pt-3 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllActivity((prev) => !prev)}
                  className="text-xs font-semibold text-zinc-300 hover:text-white transition-colors px-4 py-1.5 rounded-lg hover:bg-white/[0.05] cursor-pointer"
                >
                  {showAllActivity
                    ? 'Show less'
                    : `Show all ${visibleActivity.length} updates`}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
