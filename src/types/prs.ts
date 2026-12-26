export type Position = 'GK' | 'LB' | 'CB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';

export type AvailabilityStatus = 'Looking for Club' | 'Open to Trials' | 'Signed' | 'Inactive';

export type CardTheme = 'gold' | 'totw' | 'class_x' | 'tots' | 'icon' | 'fut_blue';

export interface PlayerPlayStyle {
  id: string;
  name: string;
  tier: 'Plus+' | 'Base';
  category?: 'Scoring' | 'Passing' | 'Defending' | 'Physical' | 'Goalkeeping' | 'Ball Control';
  note?: string;
}

export interface PlayerCard {
  id: string;
  title: string;
  edition: CardTheme;
  ovr: number;
  positionLabel?: string;
  imageUrl?: string;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
  createdAt?: string;
}

export interface MatchLineupPlayer {
  playerId: string;
  username: string;
  clubId: string;
  position?: Position | '';
  rating: number | null;
  goals: number;
  assists: number;
  cleanSheets: number;
  isMotm: boolean;
  mention: boolean;
  yellowCards?: number;
  redCards?: number;
}

export interface MatchDetailedStats {
  possessionHome?: number;
  shotsHome?: number;
  shotsAway?: number;
  shotsOnTargetHome?: number;
  shotsOnTargetAway?: number;
  passesHome?: number;
  passesAway?: number;
  tacklesHome?: number;
  tacklesAway?: number;
  savesHome?: number;
  savesAway?: number;
}

export interface AdminMatchOverride {
  status?: 'FT' | 'LIVE' | 'UPCOMING';
  homeScore?: number;
  awayScore?: number;
  dateLabel?: string;
  note?: string;
  vodUrl?: string;
  vodDuration?: string;
  homeLineup?: MatchLineupPlayer[];
  awayLineup?: MatchLineupPlayer[];
  detailedStats?: MatchDetailedStats;
  syncPlayerStats?: boolean;
  updatedAt?: string;
}

export type AttributeKey =
  | 'acceleration'
  | 'sprintSpeed'
  | 'attPosition'
  | 'finishing'
  | 'shotPower'
  | 'longShots'
  | 'volleys'
  | 'penalties'
  | 'vision'
  | 'crossing'
  | 'fkAcc'
  | 'shortPass'
  | 'longPass'
  | 'curve'
  | 'agility'
  | 'balance'
  | 'reactions'
  | 'ballControl'
  | 'dribbling'
  | 'composure'
  | 'interceptions'
  | 'headingAcc'
  | 'defAware'
  | 'standTackle'
  | 'slideTackle'
  | 'jumping'
  | 'stamina'
  | 'strength'
  | 'aggression';

export type PlayerAttributes = Record<AttributeKey, number>;

export interface AdminPlayerOverride {
  position?: Position | '';
  ovr?: number;
  playerClass?: string;
  wage?: number;
  role?: 'MANAGER' | 'ASSISTANT' | 'PLAYER';
  clubName?: string;
  clubId?: string;
  division?: string;
  posLock?: string;
  eligibility?: string;
  goals?: number;
  assists?: number;
  motms?: number;
  cleanSheets?: number;
  mentions?: number;
  avgRating?: number | null;
  bio?: string;
  playStyles?: PlayerPlayStyle[];
  cards?: PlayerCard[];
  attributes?: Partial<PlayerAttributes> | null;
  avatarUrl?: string | null;
}

export interface Player {
  id: string;
  username: string;
  clubId: string;
  clubName: string;
  division: string;
  position: Position | '';
  nationality: string;
  ovr: number;
  playerClass: string;
  wage: number;
  role: 'MANAGER' | 'ASSISTANT' | 'PLAYER';
  robloxId?: string;
  eligibility: string;
  posLock: string;
  prsScore: number;
  avgRating: number | null;
  goals: number;
  assists: number;
  motms: number;
  cleanSheets: number;
  mentions: number;
  yellowCards: number;
  redCards: number;
  matchesPlayed: number;
  wins: number;
  winRate: number;
  marketCost: number; // Wage in USD for ROFI Squad Builder ($2,650,000 cap)
  availability: AvailabilityStatus;
  seasons: number;
  trophies: number;
  avatarColors: {
    skin: string;
    hair: string;
    kitPrimary: string;
    kitSecondary: string;
  };
  bio: string;
  allTimeRank?: number;
  playStyles?: PlayerPlayStyle[];
  cards?: PlayerCard[];
  attributes?: Partial<PlayerAttributes>;
  avatarUrl?: string;
}

export interface AdminClubOverride {
  name?: string;
  shortName?: string;
  logoUrl?: string | null;
  stadium?: string;
  division?: 'Division 1' | 'Division 2' | 'Division 3';
  primaryColor?: string;
  secondaryColor?: string;
  manager?: string;
  elo?: number;
  titles?: number;
}

export interface AdminSiteSettings {
  siteName?: string;
  heroEyebrow?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  bentoImages?: {
    matchCentre?: string;
    players?: string;
    teams?: string;
    competitions?: string;
    records?: string;
  };
  bentoGrayscale?: boolean;
  competitionLogos?: {
    d1?: string;
    d2?: string;
    d3?: string;
    ucl?: string;
    uel?: string;
    uecl?: string;
  };
  updatedAt?: string;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
  league: string;
  division: 'Division 1' | 'Division 2' | 'Division 3';
  stadium: string;
  primaryColor: string;
  secondaryColor: string;
  played: number;
  maxMatches: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  elo: number;
  titles: number;
  manager: string;
  budgetUsed: number;
  budgetLeft: number;
  budgetLimit: number;
  rosterCount: number;
  rosterStatus: 'LEGAL' | 'NOT ENOUGH PLAYERS';
  form: string[];
  recruitingPositions: Position[];
}

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'assist' | 'card_yellow' | 'motm';
  playerId: string;
  playerName: string;
  clubId: string;
  detail?: string;
}

export interface MatchPlayerRating {
  playerId: string;
  username: string;
  clubId: string;
  position: Position | '';
  rating: number | null;
  goals: number;
  assists: number;
  cleanSheets?: number;
  isMotm?: boolean;
  mention?: boolean;
  yellowCards?: number;
  redCards?: number;
}

export interface Match {
  id: string;
  competition: string;
  stage: string;
  gameweek?: number;
  season: string;
  status: 'FT' | 'LIVE' | 'UPCOMING';
  minuteLabel?: string;
  dateLabel: string;
  homeClubId: string;
  homeClubName: string;
  homeScore: number;
  awayClubId: string;
  awayClubName: string;
  awayScore: number;
  note?: string;
  events: MatchEvent[];
  ratings: MatchPlayerRating[];
  homeLineup?: MatchLineupPlayer[];
  awayLineup?: MatchLineupPlayer[];
  detailedStats?: MatchDetailedStats;
  vodUrl?: string;
  vodDuration?: string;
}

export interface ActivityItem {
  id: string;
  type: 'comment' | 'match' | 'transfer';
  actorId: string;
  actorName: string;
  targetId?: string;
  targetName?: string;
  clubId?: string;
  clubName?: string;
  rating?: number;
  mention?: boolean;
  matchSummary?: string;
  matchId?: string;
  body?: string;
  timeAgo: string;
}

export interface TransferPost {
  id: string;
  kind: 'player_fa' | 'club_trial';
  authorId: string;
  authorName: string;
  clubName?: string;
  positions: Position[];
  region: 'EU' | 'NA' | 'SA';
  minRating: number;
  note: string;
  postedAt: string;
}

export interface ProfileComment {
  id: string;
  playerId: string;
  authorName: string;
  authorId: string;
  text: string;
  timeAgo: string;
}

export interface CompetitionInfo {
  slug: string;
  name: string;
  category: 'Top competitions' | 'ROFI favourites';
  season: string;
  teamsCount: number;
  leaderClub: string;
  accentColor: string;
}

export interface SearchResultItem {
  kind: 'player' | 'club' | 'competition';
  id: string;
  label: string;
  sublabel: string;
}

export interface BracketTie {
  home: string;
  hs: number | null;
  away: string;
  as: number | null;
  note: string;
}

export interface CupBracketData {
  round1: BracketTie[];
  sf: BracketTie[];
  final: BracketTie;
}

export type CupBracketsMap = Record<'UCL' | 'UEL' | 'UECL', CupBracketData>;
