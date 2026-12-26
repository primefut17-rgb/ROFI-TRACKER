import React from 'react';
import { CardTheme, Club, Player } from '../types/prs';
import { getAttributeTone, getCardStatLabels } from '../utils/playerAttributes';
import { getClassBadgeStyle } from '../utils/prsLogic';
import { ClubCrest, PlayerAvatar } from './VisualBadges';

interface FutCardPalette {
  shell: string;
  inner: string;
  border: string;
  ink: string;
  muted: string;
  divider: string;
  glow: string;
}

const CARD_PALETTES: Record<CardTheme, FutCardPalette> = {
  gold: {
    shell: 'linear-gradient(155deg, #FBF2B8 0%, #E7D286 42%, #C9A84C 100%)',
    inner: 'linear-gradient(180deg, rgba(255,252,232,0.7) 0%, rgba(235,214,142,0.5) 100%)',
    border: '#E9D386',
    ink: '#2C2208',
    muted: '#5C4A1A',
    divider: 'rgba(66, 51, 12, 0.25)',
    glow: 'radial-gradient(circle at 75% 20%, rgba(255,255,255,0.55), transparent 55%)',
  },
  totw: {
    shell: 'linear-gradient(155deg, #27272A 0%, #111113 48%, #09090B 100%)',
    inner: 'linear-gradient(180deg, rgba(250,204,21,0.12) 0%, rgba(24,24,27,0.4) 100%)',
    border: '#EAB308',
    ink: '#FDE68A',
    muted: '#A1A1AA',
    divider: 'rgba(234, 179, 8, 0.35)',
    glow: 'radial-gradient(circle at 75% 18%, rgba(250,204,21,0.28), transparent 55%)',
  },
  class_x: {
    shell: 'linear-gradient(155deg, #F4F4F5 0%, #D4D4D8 40%, #71717A 100%)',
    inner: 'linear-gradient(180deg, rgba(255,255,255,0.55) 0%, rgba(161,161,170,0.35) 100%)',
    border: '#FFFFFF',
    ink: '#09090B',
    muted: '#3F3F46',
    divider: 'rgba(9, 9, 11, 0.22)',
    glow: 'radial-gradient(circle at 75% 18%, rgba(255,255,255,0.75), transparent 55%)',
  },
  tots: {
    shell: 'linear-gradient(155deg, #1E293B 0%, #0F172A 55%, #020617 100%)',
    inner: 'linear-gradient(180deg, rgba(56,189,248,0.15) 0%, rgba(15,23,42,0.45) 100%)',
    border: '#38BDF8',
    ink: '#E0F2FE',
    muted: '#94A3B8',
    divider: 'rgba(56, 189, 248, 0.35)',
    glow: 'radial-gradient(circle at 75% 18%, rgba(56,189,248,0.32), transparent 55%)',
  },
  icon: {
    shell: 'linear-gradient(155deg, #FFFDF7 0%, #EFE8D4 48%, #CFC09B 100%)',
    inner: 'linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(207,192,155,0.35) 100%)',
    border: '#CBB88A',
    ink: '#292112',
    muted: '#6E5E3E',
    divider: 'rgba(110, 94, 62, 0.28)',
    glow: 'radial-gradient(circle at 75% 18%, rgba(255,255,255,0.85), transparent 55%)',
  },
  fut_blue: {
    shell: 'linear-gradient(155deg, #1D4ED8 0%, #1E3A8A 50%, #0B1120 100%)',
    inner: 'linear-gradient(180deg, rgba(147,197,253,0.18) 0%, rgba(15,23,42,0.45) 100%)',
    border: '#60A5FA',
    ink: '#EFF6FF',
    muted: '#BFDBFE',
    divider: 'rgba(147, 197, 253, 0.35)',
    glow: 'radial-gradient(circle at 75% 18%, rgba(147,197,253,0.35), transparent 55%)',
  },
};

export const FutShieldCard: React.FC<{
  player: Player;
  club?: Club;
  edition: CardTheme;
  ovr: number;
  positionLabel: string;
  imageUrl?: string;
  stats: { pac: number; sho: number; pas: number; dri: number; def: number; phy: number };
  isGk?: boolean;
  className?: string;
}> = ({ player, club, edition, ovr, positionLabel, imageUrl, stats, isGk, className = '' }) => {
  const palette = CARD_PALETTES[edition] ?? CARD_PALETTES.gold;
  const labels = getCardStatLabels(isGk ?? positionLabel.trim().toUpperCase() === 'GK');
  const shieldClip =
    'polygon(50% 0%, 92% 7%, 100% 13%, 97% 79%, 85% 91%, 50% 100%, 15% 91%, 3% 79%, 0% 13%, 8% 7%)';

  return (
    <div
      className={`relative w-[208px] h-[296px] select-none drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)] ${className}`}
      style={{
        clipPath: shieldClip,
        background: palette.border,
        padding: '2.5px',
      }}
    >
      <div
        className="relative w-full h-full flex flex-col justify-between px-4 pt-6 pb-7 overflow-hidden"
        style={{
          clipPath: shieldClip,
          background: palette.shell,
          color: palette.ink,
        }}
      >
        {/* Subtle metallic diagonal highlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: palette.glow }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(125deg, transparent 0px, transparent 14px, rgba(255,255,255,0.28) 14px, rgba(255,255,255,0.28) 15px)',
          }}
        />

        {/* Top: OVR + POS + Crest & Avatar */}
        <div className="relative z-10 flex items-start justify-between gap-1 pt-1">
          <div className="flex flex-col items-center w-12 shrink-0 leading-none">
            <span className="font-display text-[32px] font-black tracking-tight tabular-nums leading-none">
              {ovr}
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-wide mt-0.5">
              {positionLabel}
            </span>
            <span
              className="w-6 h-[1px] my-1.5"
              style={{ backgroundColor: palette.divider }}
            />
            <span
              className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded leading-none ${getClassBadgeStyle(
                player.playerClass
              )}`}
            >
              {player.playerClass}
            </span>
            <span
              className="w-6 h-[1px] my-1.5"
              style={{ backgroundColor: palette.divider }}
            />
            {player.clubId !== 'free-agent' ? (
              <div className="w-7 h-7 flex items-center justify-center">
                <ClubCrest club={club} clubName={player.clubName} size="md" />
              </div>
            ) : (
              <span className="text-[8px] font-black tracking-wider uppercase opacity-75">
                FA
              </span>
            )}
          </div>

          <div className="flex-1 flex justify-center pt-1.5">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={player.username}
                className="w-[106px] h-[106px] rounded-2xl object-cover shadow-md border border-black/10 bg-[#0D0D0F]"
              />
            ) : (
              <PlayerAvatar
                player={player}
                shape="rounded"
                sizeClass="w-[104px] h-[104px] border border-black/15 shadow-md"
              />
            )}
          </div>
        </div>

        {/* Name Band */}
        <div
          className="relative z-10 text-center py-1.5 mt-1 border-t border-b"
          style={{ borderColor: palette.divider }}
        >
          <div className="font-display text-[15px] font-black uppercase tracking-wide truncate px-1">
            {player.username}
          </div>
        </div>

        {/* Bottom 6-stat grid */}
        <div className="relative z-10 grid grid-cols-2 gap-x-4 px-2 pt-2 text-[13px] leading-snug">
          <div
            className="space-y-0.5 pr-3 border-r"
            style={{ borderColor: palette.divider }}
          >
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.pac}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.pac}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.sho}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.sho}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.pas}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.pas}
              </span>
            </div>
          </div>
          <div className="space-y-0.5 pl-1">
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.dri}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.dri}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.def}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.def}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono-num">
              <span className="font-black">{stats.phy}</span>
              <span className="text-[11px] font-semibold tracking-wide" style={{ color: palette.muted }}>
                {labels.phy}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom point mark */}
        <div className="relative z-10 flex justify-center pt-1">
          <span
            className="w-6 h-[2px] rounded-full opacity-55"
            style={{ backgroundColor: palette.ink }}
          />
        </div>
      </div>
    </div>
  );
};

export const AttributeArcGauge: React.FC<{
  title: string;
  value: number;
}> = ({ title, value }) => {
  const clamped = Math.max(0, Math.min(99, value));
  const tone = getAttributeTone(clamped);

  // Classic FIFA horseshoe arc (244° sweep starting bottom-left to bottom-right)
  const r = 34;
  const cx = 44;
  const cy = 44;
  const startAngle = 148;
  const endAngle = 392;
  const sweep = endAngle - startAngle;
  const fillAngle = startAngle + sweep * (clamped / 99);
  const fillLargeArc = fillAngle - startAngle > 180 ? 1 : 0;

  const polar = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };
  const [sx, sy] = polar(startAngle);
  const [ex, ey] = polar(endAngle);
  const [fx, fy] = polar(fillAngle);
  const trackD = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 1 1 ${ex.toFixed(2)} ${ey.toFixed(2)}`;
  const fillD =
    clamped > 0
      ? `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${fillLargeArc} 1 ${fx.toFixed(2)} ${fy.toFixed(2)}`
      : '';

  return (
    <div className="flex flex-col items-center">
      <div className="text-[11px] font-display font-bold tracking-[0.12em] text-zinc-200 uppercase mb-1">
        {title}
      </div>
      <div className="relative w-[88px] h-[68px] flex items-center justify-center">
        <svg viewBox="0 0 88 74" className="w-full h-full" aria-hidden="true">
          <path
            d={trackD}
            fill="none"
            stroke="#3F3F46"
            strokeWidth="7.5"
            strokeLinecap="butt"
          />
          {fillD && (
            <path
              d={fillD}
              fill="none"
              stroke={tone.stroke}
              strokeWidth="7.5"
              strokeLinecap="butt"
            />
          )}
        </svg>
        <span
          className={`absolute top-[24px] font-display text-[28px] font-extrabold leading-none tabular-nums ${tone.textClass}`}
        >
          {clamped}
        </span>
      </div>
    </div>
  );
};
