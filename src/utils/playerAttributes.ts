import { AttributeKey, CardTheme, Player, PlayerAttributes } from '../types/prs';

export type AttributeCategoryKey = 'pac' | 'sho' | 'pas' | 'dri' | 'def' | 'phy';

export interface AttributeGroupDef {
  key: AttributeCategoryKey;
  title: string;
  shortLabel: string;
  fields: Array<{ key: AttributeKey; label: string }>;
}

export const ATTRIBUTE_GROUPS: AttributeGroupDef[] = [
  {
    key: 'pac',
    title: 'HEA · MOSS',
    shortLabel: 'HEA',
    fields: [
      { key: 'acceleration', label: 'Moss Timing' },
      { key: 'sprintSpeed', label: 'Aerial Reach' },
    ],
  },
  {
    key: 'sho',
    title: 'SHOOTING',
    shortLabel: 'SHO',
    fields: [
      { key: 'attPosition', label: 'Att. Position' },
      { key: 'finishing', label: 'Finishing' },
      { key: 'shotPower', label: 'Shot Power' },
      { key: 'longShots', label: 'Long Shots' },
      { key: 'volleys', label: 'Volleys' },
      { key: 'penalties', label: 'Penalties' },
    ],
  },
  {
    key: 'pas',
    title: 'PASSING',
    shortLabel: 'PAS',
    fields: [
      { key: 'vision', label: 'Vision' },
      { key: 'crossing', label: 'Crossing' },
      { key: 'fkAcc', label: 'FK Acc.' },
      { key: 'shortPass', label: 'Short Pass' },
      { key: 'longPass', label: 'Long Pass' },
      { key: 'curve', label: 'Curve' },
    ],
  },
  {
    key: 'dri',
    title: 'DRIBBLING',
    shortLabel: 'DRI',
    fields: [
      { key: 'agility', label: 'Agility' },
      { key: 'balance', label: 'Balance' },
      { key: 'reactions', label: 'Reactions' },
      { key: 'ballControl', label: 'Ball Control' },
      { key: 'dribbling', label: 'Dribbling' },
      { key: 'composure', label: 'Composure' },
    ],
  },
  {
    key: 'def',
    title: 'DEFENDING',
    shortLabel: 'DEF',
    fields: [
      { key: 'interceptions', label: 'Interceptions' },
      { key: 'headingAcc', label: 'Heading Acc.' },
      { key: 'defAware', label: 'Def. Aware' },
      { key: 'standTackle', label: 'Stand Tackle' },
      { key: 'slideTackle', label: 'Slide Tackle' },
    ],
  },
  {
    key: 'phy',
    title: 'INTELLIGENCE',
    shortLabel: 'INT',
    fields: [
      { key: 'jumping', label: 'Positioning IQ' },
      { key: 'stamina', label: 'Decision Making' },
      { key: 'strength', label: 'Off-Ball Vision' },
      { key: 'aggression', label: 'Game Reading' },
    ],
  },
];

export const GK_ATTRIBUTE_GROUPS: AttributeGroupDef[] = [
  {
    key: 'pac',
    title: 'DIVING',
    shortLabel: 'DIV',
    fields: [
      { key: 'acceleration', label: 'Shot Diving' },
      { key: 'sprintSpeed', label: 'Corner Reach' },
    ],
  },
  {
    key: 'sho',
    title: 'HANDLING',
    shortLabel: 'HAN',
    fields: [
      { key: 'attPosition', label: 'Catching' },
      { key: 'finishing', label: 'Grip Security' },
      { key: 'shotPower', label: 'Cross Claiming' },
      { key: 'longShots', label: 'High Balls' },
      { key: 'volleys', label: 'Parry Control' },
      { key: 'penalties', label: 'Smothering' },
    ],
  },
  {
    key: 'pas',
    title: 'KICKING',
    shortLabel: 'KIC',
    fields: [
      { key: 'vision', label: 'Distribution' },
      { key: 'crossing', label: 'Long Throws' },
      { key: 'fkAcc', label: 'Goal Kicks' },
      { key: 'shortPass', label: 'Short Pass' },
      { key: 'longPass', label: 'Long Pass' },
      { key: 'curve', label: 'Side Volley' },
    ],
  },
  {
    key: 'dri',
    title: 'REFLEXES',
    shortLabel: 'REF',
    fields: [
      { key: 'agility', label: 'Close Range' },
      { key: 'balance', label: '1v1 Saves' },
      { key: 'reactions', label: 'Reactions' },
      { key: 'ballControl', label: 'Ball Control' },
      { key: 'dribbling', label: 'Footwork' },
      { key: 'composure', label: 'Penalty Saving' },
    ],
  },
  {
    key: 'def',
    title: 'SPEED',
    shortLabel: 'SPE',
    fields: [
      { key: 'interceptions', label: 'Rush Out' },
      { key: 'headingAcc', label: 'Acceleration' },
      { key: 'defAware', label: 'Sprint Speed' },
      { key: 'standTackle', label: 'Box Sweep' },
      { key: 'slideTackle', label: 'Recovery Speed' },
    ],
  },
  {
    key: 'phy',
    title: 'POSITIONING',
    shortLabel: 'POS',
    fields: [
      { key: 'jumping', label: 'Box Positioning' },
      { key: 'stamina', label: 'Angle Coverage' },
      { key: 'strength', label: 'Box Command' },
      { key: 'aggression', label: 'Composure' },
    ],
  },
];

export function getAttributeGroups(isGk: boolean): AttributeGroupDef[] {
  return isGk ? GK_ATTRIBUTE_GROUPS : ATTRIBUTE_GROUPS;
}

export function getCardStatLabels(isGk: boolean): Record<AttributeCategoryKey, string> {
  return isGk
    ? { pac: 'DIV', sho: 'HAN', pas: 'KIC', dri: 'REF', def: 'SPE', phy: 'POS' }
    : { pac: 'HEA', sho: 'SHO', pas: 'PAS', dri: 'DRI', def: 'DEF', phy: 'INT' };
}

export const ALL_ATTRIBUTE_KEYS: AttributeKey[] = ATTRIBUTE_GROUPS.flatMap((g) =>
  g.fields.map((f) => f.key)
);

function clampStat(val: number): number {
  return Math.max(25, Math.min(99, Math.round(val)));
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const VALID_POSITIONS = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'] as const;
export type ValidPositionKey = (typeof VALID_POSITIONS)[number];

/**
 * Extracts a canonical ROFI position from a player's posLock first, falling back to position.
 * Returns null when the player is FLEX / unlocked with no assigned position.
 */
export function resolveEffectivePosition(player: Pick<Player, 'posLock' | 'position'>): ValidPositionKey | null {
  const lockRaw = (player.posLock || '').trim().toUpperCase();
  if (lockRaw && lockRaw !== 'NONE' && lockRaw !== 'FLEX') {
    const match = lockRaw.match(/\b(GK|LB|CB|RB|CDM|CM|CAM|LW|RW|ST)\b/);
    if (match) return match[1] as ValidPositionKey;
  }
  const posRaw = (player.position || '').trim().toUpperCase();
  if (posRaw && posRaw !== 'FLEX') {
    const match = posRaw.match(/\b(GK|LB|CB|RB|CDM|CM|CAM|LW|RW|ST)\b/);
    if (match) return match[1] as ValidPositionKey;
  }
  return null;
}

export function isPositionLocked(player: Pick<Player, 'posLock'>): boolean {
  const lockRaw = (player.posLock || '').trim().toUpperCase();
  if (!lockRaw || lockRaw === 'NONE' || lockRaw === 'FLEX') return false;
  return /\b(GK|LB|CB|RB|CDM|CM|CAM|LW|RW|ST)\b/.test(lockRaw);
}

/**
 * Offsets relative to the player's OVR (`media`).
 * Keys map to ROFI's 6 display categories:
 * - pac -> HEA · MOSS (aerial/heading/moss)
 * - sho -> SHOOTING
 * - pas -> PASSING
 * - dri -> DRIBBLING
 * - def -> DEFENDING
 * - phy -> INTELLIGENCE (INT)
 */
const POSITION_OFFSETS: Record<ValidPositionKey | 'DEFAULT', Record<AttributeCategoryKey, number>> = {
  ST: { pac: 6, sho: 6, pas: -4, dri: 2, def: -24, phy: 1 },
  LW: { pac: -2, sho: 3, pas: 2, dri: 6, def: -22, phy: 0 },
  RW: { pac: -2, sho: 3, pas: 2, dri: 6, def: -22, phy: 0 },
  CAM: { pac: -4, sho: 3, pas: 6, dri: 6, def: -16, phy: 4 },
  CM: { pac: -2, sho: -1, pas: 5, dri: 3, def: -2, phy: 4 },
  CDM: { pac: 3, sho: -10, pas: 3, dri: -2, def: 6, phy: 6 },
  LB: { pac: -1, sho: -14, pas: 2, dri: 1, def: 5, phy: 4 },
  RB: { pac: -1, sho: -14, pas: 2, dri: 1, def: 5, phy: 4 },
  CB: { pac: 7, sho: -22, pas: -6, dri: -10, def: 7, phy: 5 },
  // GK uses DIV (pac), HAN (sho), KIC (pas), REF (dri), SPE (def), POS (phy)
  GK: { pac: 1, sho: 0, pas: -3, dri: 2, def: -8, phy: 1 },
  // Unlocked / FLEX players stay centered directly on their OVR (`media`)
  DEFAULT: { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 },
};

export interface ResolvedAttributes {
  values: PlayerAttributes;
  categories: Record<AttributeCategoryKey, number>;
  effectivePosition: ValidPositionKey | null;
  posLocked: boolean;
  source: 'manual' | 'card' | 'poslock' | 'ovr';
}

export function resolvePlayerAttributes(player: Player): ResolvedAttributes {
  const base = Math.max(25, Math.min(99, Math.round(player.ovr)));
  const effectivePosition = resolveEffectivePosition(player);
  const posLocked = isPositionLocked(player);
  const offsets = effectivePosition
    ? POSITION_OFFSETS[effectivePosition]
    : POSITION_OFFSETS.DEFAULT;
  const seed = hashSeed(player.id || player.username);

  const jitter = (idx: number, spread = 4) => {
    const x = Math.sin(seed * 0.001 + idx * 12.9898) * 43758.5453;
    const frac = x - Math.floor(x);
    return Math.round((frac - 0.5) * 2 * spread);
  };

  // Subtle match-stat nudges (only when real matches are logged)
  const goalBoost = Math.min(3, Math.round(player.goals * 0.5));
  const assistBoost = Math.min(3, Math.round(player.assists * 0.6));
  const defBoost = Math.min(3, Math.round(player.cleanSheets * 1.0));

  const primaryCard = player.cards?.[0];
  const categoryBases: Record<AttributeCategoryKey, number> = {
    pac: primaryCard ? primaryCard.pac : clampStat(base + offsets.pac + Math.round(goalBoost * 0.3)),
    sho: primaryCard ? primaryCard.sho : clampStat(base + offsets.sho + goalBoost),
    pas: primaryCard ? primaryCard.pas : clampStat(base + offsets.pas + assistBoost),
    dri: primaryCard ? primaryCard.dri : clampStat(base + offsets.dri + Math.round(assistBoost * 0.4)),
    def: primaryCard ? primaryCard.def : clampStat(base + offsets.def + defBoost),
    phy: primaryCard ? primaryCard.phy : clampStat(base + offsets.phy + Math.round(defBoost * 0.4)),
  };

  const values = {} as PlayerAttributes;
  let idx = 1;
  for (const group of ATTRIBUTE_GROUPS) {
    const catBase = categoryBases[group.key];
    const spread = effectivePosition ? 4 : 3;
    const rawOffsets = group.fields.map(() => jitter(idx++, spread));
    // Re-center sub-attribute offsets so each group's mean stays anchored to its target rating
    const meanOffset = rawOffsets.reduce((s, n) => s + n, 0) / rawOffsets.length;
    group.fields.forEach((field, i) => {
      values[field.key] = clampStat(catBase + rawOffsets[i] - meanOffset);
    });
  }

  let hasManual = false;
  if (player.attributes) {
    for (const key of ALL_ATTRIBUTE_KEYS) {
      const ov = player.attributes[key];
      if (typeof ov === 'number' && Number.isFinite(ov)) {
        values[key] = clampStat(ov);
        hasManual = true;
      }
    }
  }

  const categories = {} as Record<AttributeCategoryKey, number>;
  for (const group of ATTRIBUTE_GROUPS) {
    const sum = group.fields.reduce((acc, f) => acc + values[f.key], 0);
    categories[group.key] =
      !hasManual && primaryCard
        ? categoryBases[group.key]
        : Math.round(sum / group.fields.length);
  }

  return {
    values,
    categories,
    effectivePosition,
    posLocked,
    source: hasManual
      ? 'manual'
      : primaryCard
      ? 'card'
      : effectivePosition
      ? 'poslock'
      : 'ovr',
  };
}

export function getAttributeTone(value: number): {
  stroke: string;
  barClass: string;
  textClass: string;
} {
  if (value >= 70) {
    return {
      stroke: '#22C55E',
      barClass: 'bg-[#22C55E]',
      textClass: 'text-[#4ADE80]',
    };
  }
  if (value >= 50) {
    return {
      stroke: '#EAB308',
      barClass: 'bg-[#EAB308]',
      textClass: 'text-[#FACC15]',
    };
  }
  return {
    stroke: '#EF4444',
    barClass: 'bg-[#EF4444]',
    textClass: 'text-[#F87171]',
  };
}

export function resolveDefaultCardEdition(player: Player): CardTheme {
  const cls = player.playerClass.toUpperCase();
  if (cls === 'X' || cls === 'S+') return 'class_x';
  if (player.ovr >= 90) return 'icon';
  if (cls.startsWith('S')) return 'totw';
  return 'gold';
}

export function getEditionLabel(edition: CardTheme, playerClass: string): string {
  switch (edition) {
    case 'gold':
      return 'GOLD RARE';
    case 'totw':
      return 'TOTW EDITION';
    case 'class_x':
      return `CLASS ${playerClass || 'X'}`;
    case 'tots':
      return 'ROFI TOTS';
    case 'icon':
      return 'ROFI ICON';
    case 'fut_blue':
      return 'UCL SPECIAL';
  }
}
