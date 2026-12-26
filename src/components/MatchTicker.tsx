import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Club, Match } from '../types/prs';
import { ClubCrest, CompetitionLogo } from './VisualBadges';

interface MatchTickerProps {
  matches: Match[];
  clubs: Club[];
  onSelectMatch: (matchId: string) => void;
}

export const MatchTicker: React.FC<MatchTickerProps> = ({ matches, clubs, onSelectMatch }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const tickerMatches = matches
    .filter((m) => (m.gameweek ?? 99) <= 2)
    .slice()
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'FT' ? -1 : 1;
      return (a.gameweek ?? 1) - (b.gameweek ?? 1);
    });

  return (
    <section
      aria-label="Live, upcoming and recent matches"
      className="bg-[#0D0D0F] border-b border-white/[0.08] relative"
    >
      <div className="max-w-[1440px] mx-auto flex items-center">
        <button
          type="button"
          onClick={() => scrollBy(-320)}
          aria-label="Scroll left"
          className="h-14 w-8 shrink-0 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={scrollerRef}
          className="flex-1 flex items-stretch overflow-x-auto no-scrollbar divide-x divide-white/[0.06]"
        >
          {tickerMatches.map((match) => {
            const homeClub = clubs.find((c) => c.id === match.homeClubId);
            const awayClub = clubs.find((c) => c.id === match.awayClubId);
            const homeWon = match.status === 'FT' && match.homeScore > match.awayScore;
            const awayWon = match.status === 'FT' && match.awayScore > match.homeScore;

            return (
              <a
                key={match.id}
                href={`#/match/${match.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectMatch(match.id);
                }}
                className="shrink-0 w-[184px] px-3 py-2 hover:bg-white/[0.04] transition-colors flex flex-col justify-center gap-0.5 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5 text-[10px] font-semibold tracking-wide">
                  <span
                    className={`truncate ${
                      match.status === 'LIVE'
                        ? 'text-emerald-400'
                        : match.status === 'UPCOMING'
                        ? 'text-zinc-300'
                        : 'text-zinc-500'
                    }`}
                  >
                    {match.status === 'LIVE'
                      ? `LIVE · ${match.minuteLabel}`
                      : match.status === 'UPCOMING'
                      ? `${match.stage} · ${match.competition.replace('Division ', 'D')}`
                      : `FT · ${match.stage} · ${match.competition.replace('Division ', 'D')}`}
                  </span>
                  <CompetitionLogo competition={match.competition} size="xs" />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ClubCrest club={homeClub} clubName={match.homeClubName} size="xs" />
                    <span
                      className={`truncate ${
                        homeWon ? 'font-bold text-white' : 'font-medium text-zinc-400'
                      }`}
                    >
                      {match.homeClubName}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-xs ${
                      homeWon ? 'font-bold text-white' : 'text-zinc-400'
                    }`}
                  >
                    {match.status === 'UPCOMING' ? '–' : match.homeScore}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ClubCrest club={awayClub} clubName={match.awayClubName} size="xs" />
                    <span
                      className={`truncate ${
                        awayWon ? 'font-bold text-white' : 'font-medium text-zinc-400'
                      }`}
                    >
                      {match.awayClubName}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-xs ${
                      awayWon ? 'font-bold text-white' : 'text-zinc-400'
                    }`}
                  >
                    {match.status === 'UPCOMING' ? '–' : match.awayScore}
                  </span>
                </div>
              </a>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy(320)}
          aria-label="Scroll right"
          className="h-14 w-8 shrink-0 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
