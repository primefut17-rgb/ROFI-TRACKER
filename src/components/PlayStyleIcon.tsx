import React from 'react';
import { PlayerPlayStyle } from '../types/prs';

export interface PlayStyleCatalogEntry {
  name: string;
  category: NonNullable<PlayerPlayStyle['category']>;
  groupLabel: 'Scoring' | 'Passing' | 'Dribbling' | 'Defending' | 'Goalkeeping' | 'Other';
  description: string;
  aliases?: string[];
}

export const PLAYSTYLE_CATALOG: PlayStyleCatalogEntry[] = [
  // Scoring
  {
    name: 'Power Shot',
    category: 'Scoring',
    groupLabel: 'Scoring',
    description: 'A player who performs powerful shots with high accuracy',
  },
  {
    name: 'Dead Ball',
    category: 'Scoring',
    groupLabel: 'Scoring',
    description: 'A player who is known for being a specialist at taking set pieces/penalties',
  },
  {
    name: 'Chip Shot',
    category: 'Scoring',
    groupLabel: 'Scoring',
    description: 'A player who often chips the keeper when attempting to finish',
  },
  {
    name: 'Finesse Shot',
    category: 'Scoring',
    groupLabel: 'Scoring',
    description: 'A player who excels at placing the ball in corners when shooting',
  },
  {
    name: 'Power Header',
    category: 'Scoring',
    groupLabel: 'Scoring',
    description: 'A player with exceptional heading success rate, accuracy and power',
  },

  // Passing
  {
    name: 'Pinged Pass',
    category: 'Passing',
    groupLabel: 'Passing',
    description: 'A player who breaks the lines with his passing',
  },
  {
    name: 'Incisive Pass',
    category: 'Passing',
    groupLabel: 'Passing',
    description: 'A player who is able to place his pass at the exact area for his teammate',
  },
  {
    name: 'Long Ball Pass',
    category: 'Passing',
    groupLabel: 'Passing',
    description: 'A player who is capable of long passes/switches to his teammates',
  },
  {
    name: 'Tiki Taka',
    category: 'Passing',
    groupLabel: 'Passing',
    description: 'A player with the ability to play short quick passes, often within their first touch',
  },
  {
    name: 'Whipped Pass',
    category: 'Passing',
    groupLabel: 'Passing',
    description: 'A player who has the ability to put dangerous, high speed crosses into the box',
    aliases: ['Whipped Cross'],
  },

  // Dribbling (stored under 'Ball Control' category for API compatibility)
  {
    name: 'Flair',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player who is known to play with a unique style',
  },
  {
    name: 'Press Proven',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player known for keeping possession of the ball with many players around them',
  },
  {
    name: 'Rapid',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player who can dribble the ball with exceptional speed while performing minimal mistakes',
  },
  {
    name: 'Technical',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player who is able to beat opponents with purely technical ability',
  },
  {
    name: 'Trickster',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player known for using flashy moves to get past opponents',
  },
  {
    name: 'Quick Step',
    category: 'Ball Control',
    groupLabel: 'Dribbling',
    description: 'A player who excels in 1 on 1 dribbling scenarios',
  },

  // Defending
  {
    name: 'Block',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player with an adept blocking ability',
  },
  {
    name: 'Intercept',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player who is known for performing interceptions and keeping possession of the ball',
  },
  {
    name: 'Jockey',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player who is skilled in 1 on 1 defensive scenarios',
  },
  {
    name: 'Slide Tackle',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player known for his slide tackling ability',
  },
  {
    name: 'Anticipate',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player with the ability to read and tackle players whilst retaining possession of the ball',
  },
  {
    name: 'Bruiser',
    category: 'Defending',
    groupLabel: 'Defending',
    description: 'A player who excels at winning react battles (Second Touch)',
  },

  // Goalkeeping
  {
    name: 'GK Throw',
    category: 'Goalkeeping',
    groupLabel: 'Goalkeeping',
    description: 'A goalkeeper who often uses throws to initiate counter-attacks',
  },
  {
    name: 'Cross Claimer',
    category: 'Goalkeeping',
    groupLabel: 'Goalkeeping',
    description: 'A goalkeeper who often rushes off his line to intercept crosses',
  },
  {
    name: 'Rush Out',
    category: 'Goalkeeping',
    groupLabel: 'Goalkeeping',
    description: 'A goalkeeper who reads the game and rushes outside of his box to intercept passes',
    aliases: ['Sweeper Keeper'],
  },
  {
    name: 'Far Reach',
    category: 'Goalkeeping',
    groupLabel: 'Goalkeeping',
    description: 'A goalkeeper who is very effective at saving shots that are headed for the corners',
  },
  {
    name: 'Quick Reflexes',
    category: 'Goalkeeping',
    groupLabel: 'Goalkeeping',
    description: 'A goalkeeper who excels at saving shots at a very close proximity',
    aliases: ['Footwork'],
  },

  // Other (stored under 'Physical' category for API compatibility)
  {
    name: 'Acrobatic',
    category: 'Physical',
    groupLabel: 'Other',
    description: 'A player who tends to perform acrobatic shots, passes and clearances',
  },
  {
    name: 'Aerial',
    category: 'Physical',
    groupLabel: 'Other',
    description: 'A player who has a high success rate when it comes to winning aerial battles in both attack and defence',
  },
  {
    name: 'Leader',
    category: 'Physical',
    groupLabel: 'Other',
    description: 'A player who leads their team on the pitch',
  },
  {
    name: 'Clutch',
    category: 'Physical',
    groupLabel: 'Other',
    description: 'A player known for performing in clutch situations',
  },
];

export const PLAYSTYLE_GROUPS: Array<PlayStyleCatalogEntry['groupLabel']> = [
  'Scoring',
  'Passing',
  'Dribbling',
  'Defending',
  'Goalkeeping',
  'Other',
];

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function lookupPlayStyleMeta(name: string): PlayStyleCatalogEntry | undefined {
  const key = normalizeKey(name);
  if (!key) return undefined;
  return PLAYSTYLE_CATALOG.find(
    (entry) =>
      normalizeKey(entry.name) === key ||
      (entry.aliases && entry.aliases.some((a) => normalizeKey(a) === key))
  );
}

export function getPlayStyleDescription(name: string, fallbackNote?: string): string {
  if (fallbackNote && fallbackNote.trim()) return fallbackNote.trim();
  return lookupPlayStyleMeta(name)?.description ?? '';
}

function renderGlyph(rawName: string, category?: PlayerPlayStyle['category']): React.ReactNode {
  const meta = lookupPlayStyleMeta(rawName);
  const key = normalizeKey(meta?.name ?? rawName);

  switch (key) {
    // SCORING
    case 'power shot':
      return (
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="15" cy="12" r="3.4" fill="currentColor" stroke="none" />
          <path d="M5.5 9.5H9.5M4.5 12H8.5M6 14.5H9.5" />
          <path d="M12.5 7.5C15.5 6.8 18.5 8.5 19.2 12C18.5 15.5 15.5 17.2 12.5 16.5" strokeWidth="1.4" />
        </g>
      );
    case 'dead ball':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="15.8" cy="15.5" r="2.2" fill="currentColor" stroke="none" />
          <path d="M6.5 15.5C7 9.5 11.5 6.5 17 7.5" />
          <path d="M14.8 5.6L17.4 7.5L15 9.8" />
          <path d="M9.2 17V13M11.6 17V13" strokeWidth="1.6" />
        </g>
      );
    case 'chip shot':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M5.5 16C7.5 8 13.5 6.5 17.2 10.2" />
          <circle cx="17.5" cy="10.8" r="2" fill="currentColor" stroke="none" />
          <path d="M8.5 16.5H15.5" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx="12" cy="13.2" r="1.1" fill="currentColor" stroke="none" />
        </g>
      );
    case 'finesse shot':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="11.5" cy="14" r="3" />
          <circle cx="11.5" cy="14" r="1" fill="currentColor" stroke="none" />
          <path d="M14.2 12C15.5 9.5 14 7.5 11.5 6.8" />
          <path d="M7.5 7.5H16.5V16.5" strokeWidth="1.4" opacity="0.7" />
        </g>
      );
    case 'power header':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="14.8" cy="9.2" r="2.6" fill="currentColor" stroke="none" />
          <path d="M8.5 17.5C8.5 14.5 10 12.5 12.2 12.2" strokeWidth="2" />
          <path d="M6.8 11.2L9.2 12.5M6.2 14.2L8.8 14.2" strokeWidth="1.5" />
          <path d="M17.5 7.5L19 6.2M18 11L19.6 11.2" strokeWidth="1.4" />
        </g>
      );

    // PASSING
    case 'pinged pass':
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M5.5 12H17" />
          <path d="M12.5 7.5L17.5 12L12.5 16.5" />
          <path d="M5.5 9.2H8.5M5.5 14.8H8.5" strokeWidth="1.4" />
        </g>
      );
    case 'incisive pass':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 18.2C12 18.2 16.2 14.2 16.2 10.6A4.2 4.2 0 1 0 7.8 10.6C7.8 14.2 12 18.2 12 18.2Z" />
          <circle cx="12" cy="10.5" r="1.7" fill="currentColor" stroke="none" />
        </g>
      );
    case 'long ball pass':
      return (
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M6 16.5C8 8.5 13 6.8 17.5 11.5" />
          <path d="M14 11.8H17.8V8" />
          <circle cx="6.2" cy="16.5" r="1.5" fill="currentColor" stroke="none" />
        </g>
      );
    case 'tiki taka':
      return (
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 6.8L17.2 15.8H6.8Z" />
          <circle cx="12" cy="6.8" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="17.2" cy="15.8" r="1.6" fill="currentColor" stroke="none" />
          <circle cx="6.8" cy="15.8" r="1.6" fill="currentColor" stroke="none" />
        </g>
      );
    case 'whipped pass':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M6.5 15.5C9.5 15.5 13.5 12 15.8 7" />
          <path d="M6.5 12.2C8.8 12.2 11.5 10 13.2 6.8" strokeWidth="1.5" />
          <path d="M10.5 16.8C13.2 16.4 16 14 17.5 10.5" strokeWidth="1.5" />
        </g>
      );

    // DRIBBLING / BALL CONTROL
    case 'flair':
      return (
        <g fill="currentColor">
          <path d="M12 5.8L13.3 9.7L17.2 11L13.3 12.3L12 16.2L10.7 12.3L6.8 11L10.7 9.7Z" />
          <circle cx="16.5" cy="16" r="1.5" />
          <circle cx="7.5" cy="7.5" r="1.1" />
        </g>
      );
    case 'press proven':
      return (
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
          <circle cx="7.2" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="16.8" cy="12" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="7.2" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="16.8" r="1.2" fill="currentColor" stroke="none" />
          <path d="M8.5 8.5L10 10M15.5 8.5L14 10M8.5 15.5L10 14M15.5 15.5L14 14" strokeWidth="1.3" />
        </g>
      );
    case 'rapid':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="14" cy="7.5" r="1.7" fill="currentColor" stroke="none" />
          <path d="M9.5 12L12.5 10L15 12.2L17.5 11.2" />
          <path d="M12.5 12.5L10.5 16.8M13.5 13L15.8 16.2" />
          <path d="M5.5 10H8M5 13H7.5" strokeWidth="1.5" />
        </g>
      );
    case 'technical':
      return (
        <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M6.5 14.5L10 11L13.5 14.5L17.5 9.5" />
          <path d="M14.5 9.5H17.8V12.8" />
          <path d="M6.5 9.5L9.5 7.5" strokeWidth="1.5" />
        </g>
      );
    case 'trickster':
      return (
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 6.2C14.5 9 16.8 10.6 16.8 13.5A4.8 4.8 0 0 1 7.2 13.5C7.2 11.2 8.8 9.6 10 8.5C10.2 9.8 11 10.4 11.5 10.4C11.8 8.8 12 7.5 12 6.2Z" fill="currentColor" stroke="none" />
        </g>
      );
    case 'quick step':
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M7.5 11.5L12 7L16.5 11.5" />
          <path d="M7.5 16.2L12 11.7L16.5 16.2" />
        </g>
      );

    // DEFENDING
    case 'block':
      return (
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M7 8.5H17V16.5H7Z" />
          <path d="M7 12.5H17M12 8.5V12.5M9.5 12.5V16.5M14.5 12.5V16.5" strokeWidth="1.4" />
        </g>
      );
    case 'intercept':
      return (
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M8 7.5V12.5A4 4 0 0 0 16 12.5V7.5" />
          <path d="M6.8 9.2H9.2M14.8 9.2H17.2" strokeWidth="1.8" />
        </g>
      );
    case 'jockey':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="12" cy="8.2" r="1.8" fill="currentColor" stroke="none" />
          <path d="M12 10.5V15M9.2 12.5H14.8" />
          <path d="M7 12.5L5.2 12.5M17 12.5L18.8 12.5" strokeWidth="1.5" />
          <path d="M9.5 16.8L12 15L14.5 16.8" />
        </g>
      );
    case 'slide tackle':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M5.5 15.5H15.5L17.5 11.5" />
          <circle cx="17.2" cy="8.2" r="1.8" fill="currentColor" stroke="none" />
          <path d="M7.5 12.2L11.5 10.5L13.5 13.5" />
          <circle cx="9.8" cy="8.8" r="1.4" fill="currentColor" stroke="none" />
        </g>
      );
    case 'anticipate':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M5.5 12C7.4 8.8 9.6 7.5 12 7.5C14.4 7.5 16.6 8.8 18.5 12C16.6 15.2 14.4 16.5 12 16.5C9.6 16.5 7.4 15.2 5.5 12Z" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </g>
      );
    case 'bruiser':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M8.5 15.5C7 14 7 11.2 8.5 9.2L10.5 7.5L12.5 9L11.5 11.5H15.2C16.6 11.5 17.5 12.6 17.5 14C17.5 15.5 16.3 16.5 14.5 16.5H10.5C9.6 16.5 9 16 8.5 15.5Z" fill="currentColor" stroke="none" />
        </g>
      );

    // GOALKEEPING
    case 'gk throw':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M6.5 15.8C8.5 10.5 13 8.2 17.2 8.5" />
          <circle cx="17.2" cy="8.5" r="2" fill="currentColor" stroke="none" />
          <path d="M7.5 16.5L11.2 13.5L13.5 16.2" />
        </g>
      );
    case 'cross claimer':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="12" cy="9.2" r="2.4" fill="currentColor" stroke="none" />
          <path d="M7 13.5C8.5 11.5 9.5 10 10.5 9.5M17 13.5C15.5 11.5 14.5 10 13.5 9.5" />
          <path d="M7.5 16.5H16.5" strokeWidth="1.6" />
        </g>
      );
    case 'rush out':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M7 7.5V16.5" strokeWidth="2" />
          <path d="M9.5 12H17.5" />
          <path d="M13.8 8.5L17.5 12L13.8 15.5" />
        </g>
      );
    case 'far reach':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="17" cy="8.2" r="2" fill="currentColor" stroke="none" />
          <path d="M6.5 16L13.8 10.8" strokeWidth="2" />
          <path d="M11 9.5L14.5 10.5L13.5 14" />
          <path d="M5.5 13L8.2 14.5" strokeWidth="1.4" />
        </g>
      );
    case 'quick reflexes':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M13.2 5.8L7.5 12.8H12L10.8 18.2L16.5 11.2H12L13.2 5.8Z" fill="currentColor" stroke="none" />
        </g>
      );

    // OTHER / PHYSICAL
    case 'acrobatic':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="16.5" cy="7.5" r="1.9" fill="currentColor" stroke="none" />
          <path d="M7 15.5L10.5 12.5L13.8 14.5L15.2 10.8" />
          <circle cx="8.2" cy="10.2" r="1.4" fill="currentColor" stroke="none" />
        </g>
      );
    case 'aerial':
      return (
        <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="12" cy="8" r="2.2" fill="currentColor" stroke="none" />
          <path d="M7.5 14L12 10.5L16.5 14" />
          <path d="M8.5 17H15.5" strokeWidth="1.6" />
        </g>
      );
    case 'leader':
      return (
        <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M12 6.2L17 8.4V12.5C17 15.4 14.8 17.5 12 18.5C9.2 17.5 7 15.4 7 12.5V8.4Z" />
          <path d="M9.5 11.2L12 13.5L14.5 11.2" strokeWidth="1.9" />
        </g>
      );
    case 'clutch':
      return (
        <path
          d="M12 5.8L13.9 9.7L18.2 10.3L15.1 13.3L15.8 17.6L12 15.5L8.2 17.6L8.9 13.3L5.8 10.3L10.1 9.7Z"
          fill="currentColor"
        />
      );

    default:
      // Fallback by category
      if (category === 'Goalkeeping') {
        return <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" fill="none" />;
      }
      if (category === 'Scoring') {
        return (
          <path
            d="M12 6L14 10L18 10.5L15 13.5L15.8 17.5L12 15.5L8.2 17.5L9 13.5L6 10.5L10 10Z"
            fill="currentColor"
          />
        );
      }
      return (
        <path
          d="M12 7L16.5 12L12 17L7.5 12Z"
          fill="currentColor"
        />
      );
  }
}

export const PlayStyleDiamond: React.FC<{
  name: string;
  tier?: 'Plus+' | 'Base';
  category?: PlayerPlayStyle['category'];
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animated?: boolean;
  title?: string;
}> = ({ name, tier = 'Base', category, size = 'md', animated = true, title }) => {
  const isPlus = tier === 'Plus+';
  const dim =
    size === 'xs'
      ? 'w-6 h-6'
      : size === 'sm'
      ? 'w-8 h-8'
      : size === 'md'
      ? 'w-11 h-11'
      : 'w-14 h-14';
  const glyphSize =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
      ? 'w-4 h-4'
      : size === 'md'
      ? 'w-5 h-5'
      : 'w-7 h-7';
  const plusSize =
    size === 'xs'
      ? 'w-2.5 h-2.5 text-[7px] -top-0.5 -right-0.5'
      : size === 'sm'
      ? 'w-3 h-3 text-[8px] -top-0.5 -right-0.5'
      : 'w-4 h-4 text-[10px] top-0 right-0';

  const uid = React.useId().replace(/:/g, '');
  const goldGradId = `ps-gold-${uid}`;
  const silverGradId = `ps-silver-${uid}`;

  const meta = lookupPlayStyleMeta(name);
  const tooltip = title ?? `${name}${isPlus ? '+' : ''}${meta ? ` — ${meta.description}` : ''}`;

  return (
    <span
      title={tooltip}
      aria-label={name}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dim} ${
        animated ? (isPlus ? 'ps-diamond-plus' : 'ps-diamond-base') : ''
      }`}
    >
      <svg viewBox="0 0 40 40" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={silverGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F4F4F5" />
            <stop offset="100%" stopColor="#D4D4D8" />
          </linearGradient>
        </defs>
        {/* Outer Diamond */}
        <path
          d="M20 2.5L37.5 20L20 37.5L2.5 20Z"
          fill={isPlus ? `url(#${goldGradId})` : `url(#${silverGradId})`}
          stroke={isPlus ? '#FDE68A' : '#FFFFFF'}
          strokeWidth={isPlus ? '2' : '1.4'}
          strokeLinejoin="round"
        />
        {/* Inner Facet Line */}
        <path
          d="M20 6L34 20L20 34L6 20Z"
          fill="none"
          stroke={isPlus ? 'rgba(69, 26, 3, 0.25)' : 'rgba(9, 9, 11, 0.14)'}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className={`absolute ${glyphSize} ${isPlus ? 'text-[#271502]' : 'text-[#09090B]'} ${
          animated ? 'ps-glyph' : ''
        }`}
        aria-hidden="true"
      >
        {renderGlyph(name, category ?? meta?.category)}
      </svg>
      {isPlus && (
        <span
          className={`absolute inline-flex items-center justify-center rounded-full bg-[#09090B] border border-amber-300 text-amber-300 font-black leading-none shadow-sm ${plusSize}`}
          aria-hidden="true"
        >
          +
        </span>
      )}
    </span>
  );
};
