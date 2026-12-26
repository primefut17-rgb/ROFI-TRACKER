import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Search, SlidersHorizontal, X } from 'lucide-react';
import { Club, CompetitionInfo, Player, SearchResultItem } from '../types/prs';
import { searchEntities } from '../utils/prsLogic';
import { ClubCrest, CompetitionLogo, PlayerAvatar, PrsBrandMark } from './VisualBadges';

interface NavbarProps {
  currentRoute: string;
  navigate: (route: string) => void;
  players: Player[];
  clubs: Club[];
  competitions: CompetitionInfo[];
  siteName?: string;
  isAdmin?: boolean;
  onOpenAdminStudio?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  navigate,
  players,
  clubs,
  competitions,
  siteName = 'ROFITracker',
  isAdmin = false,
  onOpenAdminStudio,
}) => {
  const [openMenu, setOpenMenu] = useState<'teams' | 'players' | 'competitions' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const searchResults: SearchResultItem[] = searchEntities(query, players, clubs, competitions, 8);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const go = (route: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    setSearchFocused(false);
    setQuery('');
    navigate(route);
  };

  const isHome = currentRoute === '/' || currentRoute === '';
  const isMatches = currentRoute.startsWith('/matches') || currentRoute.startsWith('/match/');
  const isTeams = ['/teams', '/top25', '/liveteams', '/builder', '/h2h'].some((p) =>
    currentRoute.startsWith(p)
  ) || currentRoute.startsWith('/club/');
  const isPlayers = ['/players', '/live', '/top50', '/stats', '/records', '/compare'].some((p) =>
    currentRoute.startsWith(p)
  ) || currentRoute.startsWith('/player/');
  const isUefa = currentRoute.startsWith('/uefa');
  const isComps = ['/competitions', '/competition/', '/tables', '/brackets'].some((p) =>
    currentRoute.startsWith(p)
  );
  const isVods = currentRoute.startsWith('/vods');

  const navLinkClass = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-white text-[#09090B]'
        : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
    }`;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 bg-[#0D0D0F]/95 backdrop-blur-md border-b border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Zone 1: Brand + Primary Links */}
        <div className="flex items-center gap-6 min-w-0">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className="flex items-center gap-2.5 text-white font-display font-extrabold text-[18px] tracking-tight whitespace-nowrap shrink-0"
          >
            <PrsBrandMark className="w-7 h-7 rounded-lg ring-1 ring-white/15" />
            <span>{siteName}</span>
          </a>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                go('/');
              }}
              className={navLinkClass(isHome)}
            >
              Home
            </a>

            <a
              href="#/matches"
              onClick={(e) => {
                e.preventDefault();
                go('/matches');
              }}
              className={navLinkClass(isMatches)}
            >
              Matches
            </a>

            {/* Teams Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'teams'}
                onClick={() => setOpenMenu(openMenu === 'teams' ? null : 'teams')}
                className={`${navLinkClass(isTeams)} inline-flex items-center gap-1`}
              >
                <span>Teams</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openMenu === 'teams' && (
                <div className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-[#131316] border border-white/10 shadow-2xl p-2 z-50">
                  {[
                    { route: '/teams', title: 'All teams', desc: 'Squads, finishes & rosters' },
                    { route: '/top25', title: 'All-Time Top 25 Teams', desc: 'The 25 greatest team-seasons, ranked' },
                    { route: '/liveteams', title: 'Live ranking', desc: 'Club standings, live' },
                    { route: '/builder', title: 'Squad builder', desc: 'Plan a concept squad within a budget' },
                    { route: '/h2h', title: 'Club head-to-head', desc: "Two clubs' all-time record" },
                  ].map((item) => (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => go(item.route)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] transition-colors block cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="text-xs text-zinc-400">{item.desc}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Players Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'players'}
                onClick={() => setOpenMenu(openMenu === 'players' ? null : 'players')}
                className={`${navLinkClass(isPlayers)} inline-flex items-center gap-1`}
              >
                <span>Players</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openMenu === 'players' && (
                <div className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-[#131316] border border-white/10 shadow-2xl p-2 z-50">
                  {[
                    { route: '/players', title: 'All players', desc: 'Every player, searchable' },
                    { route: '/live', title: 'Live ranking', desc: 'Live & past campaign rankings' },
                    { route: '/top50', title: 'All-Time Top 50', desc: 'The 50 greatest PRSers, ranked' },
                    { route: '/stats', title: 'Stat leaders', desc: 'Goals, assists, MOTMs' },
                    { route: '/records', title: 'Records', desc: 'All-time peaks & bests' },
                    { route: '/compare', title: 'Head to head', desc: 'Compare two players' },
                  ].map((item) => (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => go(item.route)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/[0.06] transition-colors block cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="text-xs text-zinc-400">{item.desc}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <a
              href="#/uefa"
              onClick={(e) => {
                e.preventDefault();
                go('/uefa');
              }}
              className={navLinkClass(isUefa)}
            >
              UEFA
            </a>

            {/* Competitions Mega Menu */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'competitions'}
                onClick={() => setOpenMenu(openMenu === 'competitions' ? null : 'competitions')}
                className={`${navLinkClass(isComps)} inline-flex items-center gap-1`}
              >
                <span>Competitions</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {openMenu === 'competitions' && (
                <div className="absolute left-0 top-full mt-2 w-[540px] rounded-xl bg-[#131316] border border-white/10 shadow-2xl p-4 z-50 grid grid-cols-3 gap-4">
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-400 px-2 mb-2">
                      Top competitions
                    </h3>
                    <div className="space-y-1">
                      {competitions
                        .filter((c) => c.category === 'Top competitions')
                        .map((comp) => (
                          <button
                            key={comp.slug}
                            type="button"
                            onClick={() => go(`/competition/${comp.slug}`)}
                            className="w-full flex items-center gap-2 text-left px-2 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                          >
                            <CompetitionLogo competition={`${comp.slug} ${comp.name}`} size="xs" />
                            <span className="truncate">{comp.name}</span>
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => go('/competitions')}
                        className="w-full text-left px-2 py-1.5 text-xs font-semibold text-white hover:underline cursor-pointer"
                      >
                        View all ROFI S11 competitions →
                      </button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-400 px-2 mb-2">
                      ROFI favourites
                    </h3>
                    <div className="space-y-1">
                      {competitions
                        .filter((c) => c.category === 'ROFI favourites')
                        .map((comp) => (
                          <button
                            key={comp.slug}
                            type="button"
                            onClick={() => go(`/competition/${comp.slug}`)}
                            className="w-full flex items-center gap-2 text-left px-2 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                          >
                            <CompetitionLogo competition={`${comp.slug} ${comp.name}`} size="xs" />
                            <span className="truncate">{comp.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-400 px-2 mb-2">Explore</h3>
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => go('/tables')}
                        className="w-full text-left px-2 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        League tables
                      </button>
                      <button
                        type="button"
                        onClick={() => go('/brackets')}
                        className="w-full text-left px-2 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        Knockouts
                      </button>
                      <button
                        type="button"
                        onClick={() => go('/stats')}
                        className="w-full text-left px-2 py-1.5 rounded-md text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                      >
                        Player rankings
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <a
              href="#/vods"
              onClick={(e) => {
                e.preventDefault();
                go('/vods');
              }}
              className={navLinkClass(isVods)}
            >
              VODs
            </a>
          </nav>
        </div>

        {/* Zone 3: Search + Login + Mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative hidden sm:block">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search players, clubs, divisions..."
              aria-label="Search players, clubs or competitions"
              className="w-52 md:w-64 xl:w-72 pl-8 pr-3 py-1.5 rounded-full bg-[#151518] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/50 transition-colors"
            />
            {searchFocused && query.trim().length > 0 && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-xl bg-[#131316] border border-white/10 shadow-2xl p-2 z-50">
                {searchResults.length === 0 ? (
                  <div className="px-3 py-4 text-xs text-zinc-400 text-center">
                    No players, clubs or competitions matched &ldquo;{query}&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {searchResults.map((item) => {
                      const player =
                        item.kind === 'player'
                          ? players.find((p) => p.id === item.id)
                          : undefined;
                      const club =
                        item.kind === 'club' ? clubs.find((c) => c.id === item.id) : undefined;
                      return (
                        <button
                          key={`${item.kind}-${item.id}`}
                          type="button"
                          onClick={() => {
                            if (item.kind === 'player') go(`/player/${item.id}`);
                            else if (item.kind === 'club') go(`/club/${item.id}`);
                            else go(`/competition/${item.id}`);
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/[0.06] text-left cursor-pointer"
                        >
                          {item.kind === 'player' && <PlayerAvatar player={player} size="sm" />}
                          {item.kind === 'club' && <ClubCrest club={club} size="md" />}
                          {item.kind === 'competition' && (
                            <span className="w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                              <CompetitionLogo competition={`${item.id} ${item.label}`} size="sm" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white truncate">
                              {item.label}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">
                              {item.sublabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {isAdmin && onOpenAdminStudio && (
            <button
              type="button"
              onClick={onOpenAdminStudio}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-bold text-[#09090B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Admin Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0D0D0F] px-4 py-3 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search players, clubs or competitions..."
              aria-label="Mobile search"
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#151518] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/50"
            />
            {query.trim().length > 0 && searchResults.length > 0 && (
              <div className="mt-2 rounded-lg bg-[#131316] border border-white/10 p-1.5 space-y-1">
                {searchResults.slice(0, 5).map((item) => (
                  <button
                    key={`m-${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => {
                      if (item.kind === 'player') go(`/player/${item.id}`);
                      else if (item.kind === 'club') go(`/club/${item.id}`);
                      else go(`/competition/${item.id}`);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs text-white hover:bg-white/5"
                  >
                    {item.label} <span className="text-zinc-400">· {item.sublabel}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { route: '/', label: 'Home' },
              { route: '/matches', label: 'Matches' },
              { route: '/players', label: 'Players' },
              { route: '/live', label: 'Live Ranking' },
              { route: '/teams', label: 'Teams' },
              { route: '/tables', label: 'League Tables' },
              { route: '/records', label: 'Records' },
              { route: '/builder', label: 'Squad Builder' },
              { route: '/competitions', label: 'Competitions' },
              { route: '/vods', label: 'VODs' },
              { route: '/uefa', label: 'UEFA' },
            ].map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className="text-left px-3 py-2 rounded-lg bg-[#131316] text-xs font-semibold text-zinc-200 hover:bg-[#1B1B1F]"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
