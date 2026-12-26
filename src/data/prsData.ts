import type {
  ActivityItem,
  Club,
  CompetitionInfo,
  Match,
  Player,
  ProfileComment,
} from '../types/prs.ts';

export const ROFI_CLUB_BUDGET_CAP = 2_650_000;

export const BENTO_IMAGES = {
  matchCentre: '/src/assets/images/match_centre_bvb_1797270890780.jpg',
  players: '/src/assets/images/players_humberto_cutout_1798244281228.jpg',
  teams: '/src/assets/images/teams_trophy_1797270890557.jpg',
  transferHub: '/src/assets/images/transfer_hub_milan_1797270891230.jpg',
  records: '/src/assets/images/records_golden_boot_1797270890645.jpg',
};

export const COMPETITIONS: CompetitionInfo[] = [
  {
    slug: 'division-1',
    name: 'Division 1',
    category: 'Top competitions',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'ATLETICO MADRID',
    accentColor: '#FFFFFF',
  },
  {
    slug: 'division-2',
    name: 'Division 2',
    category: 'Top competitions',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'MANCHESTER UNITED',
    accentColor: '#E4E4E7',
  },
  {
    slug: 'division-3',
    name: 'Division 3',
    category: 'Top competitions',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'BAYER LEVERKUSEN',
    accentColor: '#A1A1AA',
  },
  {
    slug: 'ucl',
    name: 'Champions League',
    category: 'ROFI favourites',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'ATLETICO MADRID',
    accentColor: '#3B82F6',
  },
  {
    slug: 'uel',
    name: 'Europa League',
    category: 'ROFI favourites',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'MANCHESTER UNITED',
    accentColor: '#F97316',
  },
  {
    slug: 'uecl',
    name: 'Conference League',
    category: 'ROFI favourites',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'BAYER LEVERKUSEN',
    accentColor: '#10B981',
  },
];

function makeClub(
  id: string,
  name: string,
  shortName: string,
  logoFile: string,
  division: Club['division'],
  primaryColor: string,
  secondaryColor: string,
  stadium: string
): Club {
  return {
    id,
    name,
    shortName,
    logoUrl: `/crests/${logoFile}`,
    league: division,
    division,
    stadium,
    primaryColor,
    secondaryColor,
    played: 0,
    maxMatches: 7,
    wins: 0,
    draws: 0,
    losses: 0,
    gf: 0,
    ga: 0,
    elo: 1500,
    titles: 0,
    manager: 'TBD',
    budgetUsed: 0,
    budgetLeft: ROFI_CLUB_BUDGET_CAP,
    budgetLimit: ROFI_CLUB_BUDGET_CAP,
    rosterCount: 0,
    rosterStatus: 'NOT ENOUGH PLAYERS',
    form: [],
    recruitingPositions: ['ST', 'CM', 'CB', 'GK'],
  };
}

export const CLUBS: Club[] = [
  // Division 1
  makeClub('atletico-madrid', 'ATLETICO MADRID', 'ATM', 'atletico-madrid.png', 'Division 1', '#CB3524', '#FFFFFF', 'Metropolitano'),
  makeClub('bayern-munich', 'BAYERN MUNICH', 'BAY', 'bayern-munich.png', 'Division 1', '#DC052D', '#FFFFFF', 'Allianz Arena'),
  makeClub('arsenal', 'ARSENAL', 'ARS', 'arsenal.png', 'Division 1', '#EF0107', '#FFFFFF', 'Emirates Stadium'),
  makeClub('manchester-city', 'MANCHESTER CITY', 'MCI', 'manchester-city.png', 'Division 1', '#6CABDD', '#FFFFFF', 'Etihad Stadium'),
  makeClub('real-madrid', 'REAL MADRID', 'RMA', 'real-madrid.png', 'Division 1', '#FFFFFF', '#09090B', 'Santiago Bernabeu'),
  makeClub('psg', 'PARIS SAINT-GERMAIN', 'PSG', 'paris-saint-germain.png', 'Division 1', '#004170', '#DA291C', 'Parc des Princes'),
  makeClub('liverpool', 'LIVERPOOL', 'LIV', 'liverpool.png', 'Division 1', '#C8102E', '#FFFFFF', 'Anfield'),
  makeClub('fc-barcelona', 'FC BARCELONA', 'BAR', 'fc-barcelona.png', 'Division 1', '#004D98', '#A50044', 'Camp Nou'),

  // Division 2
  makeClub('manchester-united', 'MANCHESTER UNITED', 'MUN', 'manchester-united.png', 'Division 2', '#DA291C', '#FFFFFF', 'Old Trafford'),
  makeClub('tottenham', 'TOTTENHAM', 'TOT', 'tottenham.png', 'Division 2', '#FFFFFF', '#132257', 'Tottenham Hotspur Stadium'),
  makeClub('napoli', 'NAPOLI', 'NAP', 'napoli.png', 'Division 2', '#008FD5', '#FFFFFF', 'Stadio Maradona'),
  makeClub('borussia-dortmund', 'BORUSSIA DORTMUND', 'BVB', 'borussia-dortmund.png', 'Division 2', '#FDE100', '#09090B', 'Signal Iduna Park'),
  makeClub('chelsea', 'CHELSEA', 'CHE', 'chelsea.png', 'Division 2', '#034694', '#FFFFFF', 'Stamford Bridge'),
  makeClub('ac-milan', 'AC MILAN', 'MIL', 'ac-milan.png', 'Division 2', '#FB090B', '#09090B', 'San Siro'),
  makeClub('inter-milan', 'INTER MILAN', 'INT', 'inter-milan.png', 'Division 2', '#010E80', '#FFFFFF', 'San Siro'),
  makeClub('juventus', 'JUVENTUS', 'JUV', 'juventus.png', 'Division 2', '#111111', '#FFFFFF', 'Allianz Stadium'),

  // Division 3
  makeClub('bayer-leverkusen', 'BAYER LEVERKUSEN', 'LEV', 'bayer-leverkusen.png', 'Division 3', '#E32221', '#09090B', 'BayArena'),
  makeClub('ss-lazio', 'SS LAZIO', 'LAZ', 'ss-lazio.png', 'Division 3', '#87D8F7', '#09090B', 'Stadio Olimpico'),
  makeClub('real-betis', 'REAL BETIS', 'BET', 'real-betis.png', 'Division 3', '#0BB363', '#FFFFFF', 'Benito Villamarin'),
  makeClub('brighton', 'BRIGHTON', 'BHA', 'brighton.png', 'Division 3', '#0057B8', '#FFFFFF', 'Amex Stadium'),
  makeClub('marseille', 'OLLYMPIQUE MARSEILLE', 'OM', 'ollympique-marseille.png', 'Division 3', '#2FAEE0', '#FFFFFF', 'Orange Velodrome'),
  makeClub('as-roma', 'AS ROMA', 'ROM', 'as-roma.png', 'Division 3', '#8E1F2F', '#F0BC42', 'Stadio Olimpico'),
  makeClub('sevilla', 'SEVILLA', 'SEV', 'sevilla.png', 'Division 3', '#D40026', '#FFFFFF', 'Ramon Sanchez-Pizjuan'),
  makeClub('aston-villa', 'ASTON VILLA', 'AVL', 'aston-villa.png', 'Division 3', '#670E36', '#95BFE5', 'Villa Park'),
];

export const PLAYERS: Player[] = [];

export const MATCHES: Match[] = [];

export const INITIAL_ACTIVITY: ActivityItem[] = [];

export const INITIAL_COMMENTS: ProfileComment[] = [];

export const BEST_XIS: Record<
  's11-gw1-totw' | 's11-class-x',
  {
    title: string;
    subtitle: string;
    slots: Array<{ role: string; playerId: string }>;
  }
> = {
  's11-gw1-totw': {
    title: 'ROFI S11 · Stat Leaders XI',
    subtitle: 'Synced live from Google Sheet.',
    slots: [],
  },
  's11-class-x': {
    title: 'ROFI S11 · Highest Rated XI',
    subtitle: 'Top OVR & Class X / S+ / S players from the ROFI26 Playersheet.',
    slots: [],
  },
};
