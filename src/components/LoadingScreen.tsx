import React, { useEffect, useRef, useState } from 'react';
import { Club } from '../types/prs';
import { ClubCrest, PrsBrandMark } from './VisualBadges';

interface LoadingScreenProps {
  clubs: Club[];
  siteName?: string;
  sheetDone: boolean;
  adminDone: boolean;
  onFinish: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  clubs,
  siteName = 'ROFITracker',
  sheetDone,
  adminDone,
  onFinish,
}) => {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);

  const sheetDoneRef = useRef(sheetDone);
  const adminDoneRef = useRef(adminDone);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    sheetDoneRef.current = sheetDone;
  }, [sheetDone]);

  useEffect(() => {
    adminDoneRef.current = adminDone;
  }, [adminDone]);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const startTime = performance.now();
    const minDurationMs = 15_000;
    const hardTimeoutMs = 20_000;
    let frameId = 0;
    let exitTimer: number | undefined;
    let unmountTimer: number | undefined;
    let done = false;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const sDone = sheetDoneRef.current;
      const aDone = adminDoneRef.current;
      const isDataReady = (sDone && aDone) || elapsed >= hardTimeoutMs;

      const timePct = Math.min(100, (elapsed / minDurationMs) * 100);
      const dataCap = isDataReady ? 100 : sDone ? 94 : aDone ? 86 : 78;
      const target = Math.min(timePct, dataCap);

      setProgress((prev) => (target > prev ? target : prev));

      if (isDataReady && elapsed >= minDurationMs) {
        setProgress(100);
        if (!done) {
          done = true;
          exitTimer = window.setTimeout(() => {
            setExiting(true);
            unmountTimer = window.setTimeout(() => onFinishRef.current(), 450);
          }, 260);
        }
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      if (exitTimer) window.clearTimeout(exitTimer);
      if (unmountTimer) window.clearTimeout(unmountTimer);
    };
  }, []);

  const roundedPct = Math.min(100, Math.round(progress));
  const litClubsCount =
    clubs.length > 0 ? Math.ceil((progress / 100) * clubs.length) : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading ${siteName} ${roundedPct}%`}
      className={`fixed inset-0 z-[100] flex flex-col justify-between bg-[#09090B] text-[#FAFAFA] overflow-hidden transition-opacity duration-[450ms] ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle monochrome stadium vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(255, 255, 255, 0.06) 0%, rgba(9, 9, 11, 0) 56%)',
        }}
      />

      {/* TOP: ROFITracker Logo & Brand Title */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-10 sm:pt-14 px-6 text-center">
        <div className="loader-fade-up flex flex-col items-center">
          <PrsBrandMark className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl ring-1 ring-white/15 shadow-[0_20px_56px_rgba(0,0,0,0.75)] mb-4 sm:mb-5" />
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            {siteName}
          </h1>
        </div>
      </div>

      {/* CENTER: Percentage & Progress Bar */}
      <div className="relative z-10 w-full max-w-md mx-auto px-6 py-8 flex flex-col items-center gap-4">
        <div className="w-full flex items-baseline justify-between gap-4">
          <span className="text-xs font-medium text-zinc-400">
            {roundedPct >= 100
              ? 'Ready'
              : sheetDone
              ? 'Preparing clubs and players'
              : 'Syncing Season 11 data'}
          </span>
          <span className="font-mono-num text-3xl sm:text-4xl font-extrabold text-white tabular-nums leading-none">
            {roundedPct}%
          </span>
        </div>

        <div className="relative w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full w-full origin-left rounded-full bg-white loader-bar-fill"
            style={{ transform: `scaleX(${Math.max(0.01, progress / 100)})` }}
          />
          {roundedPct < 100 && <div className="loader-bar-shimmer" aria-hidden="true" />}
        </div>
      </div>

      {/* BOTTOM: All Clubs Strip */}
      <div className="relative z-10 w-full border-t border-white/[0.08] bg-[#0D0D0F]/80 px-4 sm:px-8 pt-6 pb-8 sm:pb-10">
        <div className="max-w-[1160px] mx-auto space-y-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-zinc-500">
            <span>Season 11 Clubs</span>
            <span className="font-mono-num tabular-nums">
              {litClubsCount} / {clubs.length}
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-12 gap-3 sm:gap-4 items-center justify-items-center">
            {clubs.map((club, idx) => {
              const isLit = idx < litClubsCount;
              return (
                <div
                  key={club.id}
                  title={club.name}
                  className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${
                    isLit
                      ? 'opacity-100 scale-100 grayscale-0'
                      : 'opacity-25 scale-90 grayscale'
                  }`}
                >
                  <div className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center">
                    <ClubCrest club={club} size="md" />
                  </div>
                  <span className="hidden sm:block text-[10px] font-medium text-zinc-400 truncate max-w-[74px] text-center">
                    {club.shortName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
