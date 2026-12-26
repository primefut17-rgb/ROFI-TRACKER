import React, { useEffect, useState } from 'react';
import {
  ROBLOX_AVATAR_BY_ID,
  ROBLOX_AVATAR_BY_USERNAME,
  ROBLOX_ID_BY_USERNAME,
} from '../data/robloxAvatars';
import { Club, Player } from '../types/prs';

const USER_ID_RE = /^\d{1,20}$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

const liveAvatarCache = new Map<string, string | null>();
const inFlightLookups = new Map<string, Promise<string | null>>();

export function registerLiveAvatars(map: Record<string, string>): void {
  for (const [k, url] of Object.entries(map)) {
    const safe = getSafeImageUrl(url);
    if (!safe) continue;
    if (USER_ID_RE.test(k)) {
      liveAvatarCache.set(`id:${k}`, safe);
    } else {
      liveAvatarCache.set(`user:${k.toLowerCase()}`, safe);
    }
  }
}

function getStaticAvatarUrl(userId?: string, username?: string): string | null {
  if (userId && USER_ID_RE.test(userId)) {
    const cached = liveAvatarCache.get(`id:${userId}`);
    if (cached) return cached;
    if (ROBLOX_AVATAR_BY_ID[userId]) return ROBLOX_AVATAR_BY_ID[userId];
  }
  const cleanUser = username?.trim().replace(/^@/, '').toLowerCase();
  if (cleanUser) {
    const cached = liveAvatarCache.get(`user:${cleanUser}`);
    if (cached) return cached;
    if (ROBLOX_AVATAR_BY_USERNAME[cleanUser]) {
      return ROBLOX_AVATAR_BY_USERNAME[cleanUser];
    }
    const mappedId = ROBLOX_ID_BY_USERNAME[cleanUser];
    if (mappedId && ROBLOX_AVATAR_BY_ID[mappedId]) {
      return ROBLOX_AVATAR_BY_ID[mappedId];
    }
  }
  return null;
}

function getSafeImageUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.endsWith('.rbxcdn.com')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function fetchLiveRobloxAvatar(
  userId?: string,
  username?: string,
  forceRefresh = false
): Promise<string | null> {
  const validId = userId && USER_ID_RE.test(userId) ? userId : undefined;
  const cleanName = username?.trim().replace(/^@/, '');
  const validName = cleanName && USERNAME_RE.test(cleanName) ? cleanName : undefined;
  if (!validId && !validName) return null;

  const key = validId ? `id:${validId}` : `user:${validName!.toLowerCase()}`;
  if (!forceRefresh && liveAvatarCache.has(key)) {
    return liveAvatarCache.get(key) ?? null;
  }

  const existing = inFlightLookups.get(key);
  if (existing) return existing;

  const params = new URLSearchParams();
  if (validId) params.set('userId', validId);
  if (validName) params.set('username', validName);

  const promise = fetch(`/api/roblox/avatar?${params.toString()}`)
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as { imageUrl?: unknown };
      return getSafeImageUrl(data.imageUrl);
    })
    .catch(() => null)
    .then((url) => {
      liveAvatarCache.set(key, url);
      inFlightLookups.delete(key);
      return url;
    });

  inFlightLookups.set(key, promise);
  return promise;
}

export const PrsBrandMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <img
    src="/assets/aistudio/image_051b3c55.png"
    alt="ROFITracker"
    className={`object-cover rounded-md shrink-0 select-none ${className}`}
  />
);

function normalizeClubKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const CLUB_ALIAS_MAP: Record<string, string> = {
  'atletico de madrid': 'atletico-madrid',
  'atletico madrid': 'atletico-madrid',
  'atl madrid': 'atletico-madrid',
  atleti: 'atletico-madrid',
  'olympique marseille': 'ollympique-marseille',
  'olympique de marseille': 'ollympique-marseille',
  'ollympique marseille': 'ollympique-marseille',
  marseille: 'ollympique-marseille',
  'bayern munchen': 'bayern-munich',
  'bayern munich': 'bayern-munich',
  'fc bayern': 'bayern-munich',
  'fc bayern munich': 'bayern-munich',
  'man city': 'manchester-city',
  'man utd': 'manchester-united',
  'man united': 'manchester-united',
  psg: 'paris-saint-germain',
  'paris sg': 'paris-saint-germain',
  inter: 'inter-milan',
  internazionale: 'inter-milan',
  lazio: 'ss-lazio',
  roma: 'as-roma',
  barca: 'fc-barcelona',
  barcelona: 'fc-barcelona',
  milan: 'ac-milan',
  dortmund: 'borussia-dortmund',
  bvb: 'borussia-dortmund',
  leverkusen: 'bayer-leverkusen',
  spurs: 'tottenham',
  'tottenham hotspur': 'tottenham',
  betis: 'real-betis',
  'sevilla fc': 'sevilla',
  'brighton hove albion': 'brighton',
  'ssc napoli': 'napoli',
  'juventus fc': 'juventus',
};

export function findClubByName(clubs: Club[], name?: string): Club | undefined {
  if (!name) return undefined;
  const key = normalizeClubKey(name);
  if (!key || key === 'free agent' || key === 'fa' || key === 'tbd' || key === 'n a' || key === 'none') {
    return undefined;
  }
  const direct = clubs.find(
    (c) =>
      c.id === key.replace(/\s+/g, '-') ||
      normalizeClubKey(c.name) === key ||
      normalizeClubKey(c.shortName) === key
  );
  if (direct) return direct;
  const aliasId = CLUB_ALIAS_MAP[key];
  if (aliasId) {
    const byAlias = clubs.find((c) => c.id === aliasId);
    if (byAlias) return byAlias;
  }
  return clubs.find((c) => {
    const cn = normalizeClubKey(c.name);
    return cn.length >= 4 && (cn.includes(key) || key.includes(cn));
  });
}

function getSafeCrestUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  if (
    /^\/crests\/[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(url) ||
    /^\/uploads\/[a-z0-9_-]+\.(png|webp|jpg|jpeg|gif)$/i.test(url)
  ) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export const ClubCrest: React.FC<{
  club?: Club;
  clubs?: Club[];
  clubName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}> = ({ club, clubs, clubName, size = 'sm' }) => {
  const resolvedClub = club ?? (clubs && clubName ? findClubByName(clubs, clubName) : undefined);

  const dims =
    size === 'xs'
      ? 'w-4 h-4 text-[7px]'
      : size === 'sm'
      ? 'w-5 h-5 text-[8px]'
      : size === 'md'
      ? 'w-8 h-8 text-[10px]'
      : 'w-12 h-12 text-xs';

  const logoUrl = getSafeCrestUrl(resolvedClub?.logoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const bg = resolvedClub?.primaryColor ?? '#27272A';
  const accent = resolvedClub?.secondaryColor ?? '#FFFFFF';
  const label = resolvedClub?.shortName ?? (clubName ? clubName.slice(0, 3).toUpperCase() : 'ROFI');

  if (logoUrl && !imgFailed) {
    return (
      <span
        className={`${dims} relative inline-flex shrink-0 items-center justify-center select-none`}
        aria-hidden="true"
      >
        <img
          src={logoUrl}
          alt={`${resolvedClub?.name ?? clubName ?? label} crest`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain drop-shadow-sm"
        />
      </span>
    );
  }

  return (
    <span
      className={`${dims} relative inline-flex shrink-0 items-center justify-center rounded-full border border-white/15 font-extrabold tracking-tight shadow-sm select-none overflow-hidden`}
      style={{ backgroundColor: bg, color: accent }}
      aria-hidden="true"
    >
      <span
        className="absolute inset-x-0 bottom-0 h-1.5 opacity-30"
        style={{ backgroundColor: accent }}
      />
      <span className="relative z-10 leading-none">{label.slice(0, 3)}</span>
    </span>
  );
};

function getSafeCompLogoUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  if (
    /^\/competitions\/[a-z0-9_-]+\.(svg|png|webp|jpg|jpeg)$/i.test(url) ||
    /^\/uploads\/[a-z0-9_-]+\.(png|webp|jpg|jpeg|gif)$/i.test(url)
  ) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getSafeCustomImageUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url) return null;
  if (
    /^\/uploads\/[a-z0-9_-]+\.(png|webp|jpg|jpeg|gif)$/i.test(url) ||
    /^\/crests\/[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(url) ||
    /^\/competitions\/[a-z0-9_-]+\.(svg|png|webp|jpg|jpeg)$/i.test(url) ||
    /^\/src\/assets\/images\/[a-z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(url)
  ) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export type CompetitionKind = 'ucl' | 'uel' | 'uecl' | 'd1' | 'd2' | 'd3' | 'cup' | 'other';

let competitionLogoOverrides: Partial<Record<'d1' | 'd2' | 'd3' | 'ucl' | 'uel' | 'uecl', string>> = {};

export function registerCompetitionLogoOverrides(
  overrides?: Partial<Record<'d1' | 'd2' | 'd3' | 'ucl' | 'uel' | 'uecl', string>>
): void {
  competitionLogoOverrides = {};
  if (!overrides) return;
  for (const key of ['d1', 'd2', 'd3', 'ucl', 'uel', 'uecl'] as const) {
    const safe = getSafeCompLogoUrl(overrides[key]);
    if (safe) competitionLogoOverrides[key] = safe;
  }
}

export function resolveCompetitionKind(value?: string): CompetitionKind {
  const s = (value ?? '').toLowerCase();
  if (s.includes('uecl') || s.includes('conference')) return 'uecl';
  if (s.includes('uel') || s.includes('europa')) return 'uel';
  if (s.includes('ucl') || s.includes('champions')) return 'ucl';
  if (s.includes('division 1') || s === 'd1' || s === 'div 1' || s === 'div-1' || s.includes('division-1')) {
    return 'd1';
  }
  if (s.includes('division 2') || s === 'd2' || s === 'div 2' || s === 'div-2' || s.includes('division-2')) {
    return 'd2';
  }
  if (s.includes('division 3') || s === 'd3' || s === 'div 3' || s === 'div-3' || s.includes('division-3')) {
    return 'd3';
  }
  if (s.includes('cup') || s.includes('recopa') || s.includes('super')) return 'cup';
  return 'other';
}

export const CompetitionLogo: React.FC<{
  competition?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'auto' | 'icon' | 'full';
  className?: string;
}> = ({ competition, size = 'sm', variant = 'auto', className = '' }) => {
  const kind = resolveCompetitionKind(competition);
  const useIcon = variant === 'icon' || (variant === 'auto' && (size === 'xs' || size === 'sm'));

  const dims =
    size === 'xs'
      ? 'w-4 h-4'
      : size === 'sm'
      ? 'w-5 h-5'
      : size === 'md'
      ? 'w-7 h-7'
      : size === 'lg'
      ? 'w-10 h-10'
      : 'w-12 h-12';

  let src: string | null = null;
  let alt = competition ?? 'Competition';
  let isDivisionRaster = false;

  if (kind === 'ucl') {
    src = competitionLogoOverrides.ucl ?? (useIcon ? '/competitions/ucl-icon.svg' : '/competitions/ucl.svg');
    alt = 'UEFA Champions League';
  } else if (kind === 'uel') {
    src = competitionLogoOverrides.uel ?? '/competitions/uel.svg';
    alt = 'UEFA Europa League';
  } else if (kind === 'uecl') {
    src = competitionLogoOverrides.uecl ?? '/competitions/uecl.svg';
    alt = 'UEFA Conference League';
  } else if (kind === 'd1') {
    src = competitionLogoOverrides.d1 ?? '/competitions/d1.png';
    alt = 'ROFI Division 1';
    isDivisionRaster = true;
  } else if (kind === 'd2') {
    src = competitionLogoOverrides.d2 ?? '/competitions/d2.png';
    alt = 'ROFI Division 2';
    isDivisionRaster = true;
  } else if (kind === 'd3') {
    src = competitionLogoOverrides.d3 ?? '/competitions/d3.png';
    alt = 'ROFI Division 3';
    isDivisionRaster = true;
  }

  const safeSrc = src ? getSafeCompLogoUrl(src) : null;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (safeSrc && !failed) {
    const imgRadius = size === 'lg' || size === 'xl' ? 'rounded-lg' : 'rounded-md';
    return (
      <span
        className={`${dims} relative inline-flex shrink-0 items-center justify-center select-none overflow-hidden ${
          isDivisionRaster ? imgRadius : ''
        } ${className}`}
        title={alt}
      >
        <img
          src={safeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full ${isDivisionRaster ? 'object-cover' : 'object-contain drop-shadow-sm'}`}
        />
      </span>
    );
  }

  const badgeLabel =
    kind === 'd1' ? 'D1' : kind === 'd2' ? 'D2' : kind === 'd3' ? 'D3' : kind === 'cup' ? 'CUP' : 'R';

  const toneClass =
    kind === 'd1'
      ? 'bg-white text-[#09090B] border-white'
      : kind === 'd2'
      ? 'bg-zinc-200 text-[#09090B] border-zinc-300'
      : kind === 'd3'
      ? 'bg-zinc-800 text-white border-white/25'
      : 'bg-zinc-900 text-zinc-200 border-white/20';

  const textSize =
    size === 'xs'
      ? 'text-[7px]'
      : size === 'sm'
      ? 'text-[8px]'
      : size === 'md'
      ? 'text-[10px]'
      : 'text-xs';

  return (
    <span
      className={`${dims} ${toneClass} ${textSize} relative inline-flex shrink-0 items-center justify-center rounded-md border font-display font-black tracking-tight leading-none select-none ${className}`}
      title={competition ?? badgeLabel}
    >
      {badgeLabel}
    </span>
  );
};

export const PlayerAvatar: React.FC<{
  player?: Player;
  username?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'rounded';
  sizeClass?: string;
}> = ({ player, username, size = 'md', shape = 'circle', sizeClass }) => {
  const dims =
    sizeClass ??
    (size === 'sm'
      ? 'w-8 h-8'
      : size === 'md'
      ? 'w-9 h-9'
      : size === 'lg'
      ? 'w-14 h-14'
      : 'w-20 h-20');

  const radius = shape === 'rounded' ? 'rounded-2xl' : 'rounded-full';

  const skin = player?.avatarColors.skin ?? '#E5B887';
  const hair = player?.avatarColors.hair ?? '#18181B';
  const kitPrimary = player?.avatarColors.kitPrimary ?? '#27272A';
  const kitSecondary = player?.avatarColors.kitSecondary ?? '#FFFFFF';
  const name = player?.username ?? username ?? 'Player';
  const userId = player?.robloxId;

  const lookupKey = `${userId ?? ''}|${name.toLowerCase()}`;
  const customAvatarUrl = getSafeCustomImageUrl(player?.avatarUrl);
  const staticUrl = customAvatarUrl ?? getStaticAvatarUrl(userId, name);
  const [liveUrl, setLiveUrl] = useState<string | null>(() => {
    if (customAvatarUrl) return null;
    const cacheKey =
      userId && USER_ID_RE.test(userId) ? `id:${userId}` : `user:${name.toLowerCase()}`;
    return liveAvatarCache.get(cacheKey) ?? null;
  });
  const [failed, setFailed] = useState(false);
  const [retried, setRetried] = useState(false);

  useEffect(() => {
    setFailed(false);
    setRetried(false);

    if (staticUrl) {
      setLiveUrl(null);
      return;
    }

    let cancelled = false;
    fetchLiveRobloxAvatar(userId, name).then((url) => {
      if (!cancelled && url) {
        setLiveUrl(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [lookupKey, staticUrl, userId, name]);

  const activeUrl = failed ? null : customAvatarUrl ?? liveUrl ?? staticUrl;

  const handleImgError = () => {
    if (!retried) {
      setRetried(true);
      fetchLiveRobloxAvatar(userId, name, true).then((freshUrl) => {
        if (freshUrl && freshUrl !== activeUrl) {
          setLiveUrl(freshUrl);
          setFailed(false);
        } else {
          setFailed(true);
        }
      });
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className={`${dims} shrink-0 ${radius} bg-[#0D0D0F] border border-white/10 overflow-hidden flex items-center justify-center`}
      title={name}
    >
      {activeUrl ? (
        <img
          src={activeUrl}
          alt={`${name} Roblox profile`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="w-full h-full object-cover bg-[#131316]"
        />
      ) : (
        <svg viewBox="0 0 40 40" className="w-full h-full" aria-label={`${name} avatar`}>
          <rect width="40" height="40" fill="#0D0D0F" />
          {/* Shoulders / Jersey */}
          <path d="M7 40C7 31 12 27 20 27C28 27 33 31 33 40H7Z" fill={kitPrimary} />
          <path d="M16 27L20 31L24 27" stroke={kitSecondary} strokeWidth="2" fill="none" />
          {/* Neck */}
          <rect x="17" y="23" width="6" height="5" fill={skin} />
          {/* Blocky R6 Head */}
          <rect x="12" y="9" width="16" height="16" rx="4" fill={skin} />
          {/* Hair */}
          <path d="M12 13C12 9.8 14.5 7.5 20 7.5C25.5 7.5 28 9.8 28 13V13.5H12V13Z" fill={hair} />
          {/* Eyes & Smile */}
          <circle cx="16.5" cy="17" r="1.3" fill="#111111" />
          <circle cx="23.5" cy="17" r="1.3" fill="#111111" />
          <path
            d="M17 20.8C18.2 22.1 21.8 22.1 23 20.8"
            stroke="#111111"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      )}
    </div>
  );
};
