import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPlayerOverrides,
  computeClubH2H,
  computeLeagueStandings,
  computeTeamAverageRating,
  filterActivityFeed,
  formatUsd,
  getPitchCoordinates,
  getRatingTone,
  rankPlayers,
  reconcileMatchesAndPlayers,
  searchEntities,
  validateSquadBudget,
} from './prsLogic';
import { ActivityItem, Club, CompetitionInfo, Match, MatchLineupPlayer, Player } from '../types/prs';

const sampleClubs: Club[] = [
  {
    id: 'atletico-madrid',
    name: 'ATLETICO MADRID',
    shortName: 'ATM',
    league: 'Division 1',
    division: 'Division 1',
    stadium: 'Riyadh Air Metropolitano',
    primaryColor: '#CB3524',
    secondaryColor: '#FFFFFF',
    played: 1,
    maxMatches: 7,
    wins: 1,
    draws: 0,
    losses: 0,
    gf: 9,
    ga: 2,
    elo: 1890,
    titles: 2,
    manager: 'jessnaldo',
    budgetUsed: 2265000,
    budgetLeft: 385000,
    budgetLimit: 2650000,
    rosterCount: 11,
    rosterStatus: 'LEGAL',
    form: ['W'],
    recruitingPositions: ['CB', 'GK'],
  },
  {
    id: 'bayern-munich',
    name: 'BAYERN MUNICH',
    shortName: 'FCB',
    league: 'Division 1',
    division: 'Division 1',
    stadium: 'Allianz Arena',
    primaryColor: '#DC052D',
    secondaryColor: '#FFFFFF',
    played: 1,
    maxMatches: 7,
    wins: 1,
    draws: 0,
    losses: 0,
    gf: 6,
    ga: 1,
    elo: 1850,
    titles: 3,
    manager: 'xyrrentz',
    budgetUsed: 1270000,
    budgetLeft: 1380000,
    budgetLimit: 2650000,
    rosterCount: 12,
    rosterStatus: 'LEGAL',
    form: ['W'],
    recruitingPositions: ['LB'],
  },
  {
    id: 'bayer-leverkusen',
    name: 'BAYER LEVERKUSEN',
    shortName: 'B04',
    league: 'Division 3',
    division: 'Division 3',
    stadium: 'BayArena',
    primaryColor: '#E32221',
    secondaryColor: '#111111',
    played: 1,
    maxMatches: 7,
    wins: 1,
    draws: 0,
    losses: 0,
    gf: 8,
    ga: 2,
    elo: 1620,
    titles: 1,
    manager: 'alcachofox',
    budgetUsed: 1495000,
    budgetLeft: 1155000,
    budgetLimit: 2650000,
    rosterCount: 12,
    rosterStatus: 'LEGAL',
    form: ['W'],
    recruitingPositions: ['GK'],
  },
];

const samplePlayers: Player[] = [
  {
    id: 'jessnaldo',
    username: 'jessnaldo',
    clubId: 'atletico-madrid',
    clubName: 'ATLETICO MADRID',
    division: 'Division 1',
    position: 'ST',
    nationality: 'ES',
    ovr: 92,
    playerClass: 'X',
    wage: 550000,
    role: 'PLAYER',
    robloxId: '318826640',
    eligibility: 'ELIGIBLE',
    posLock: 'NONE',
    prsScore: 92.0,
    avgRating: 8.6,
    goals: 0,
    assists: 0,
    motms: 0,
    cleanSheets: 0,
    mentions: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 1,
    wins: 1,
    winRate: 100,
    marketCost: 550000,
    availability: 'Signed',
    seasons: 11,
    trophies: 3,
    avatarColors: { skin: '#E5B887', hair: '#1E1E1E', kitPrimary: '#CB3524', kitSecondary: '#FFFFFF' },
    bio: 'Class X forward.',
  },
  {
    id: 'hermanitosandox777',
    username: 'hermanitosandox777',
    clubId: 'atletico-madrid',
    clubName: 'ATLETICO MADRID',
    division: 'Division 1',
    position: 'CAM',
    nationality: 'AR',
    ovr: 90,
    playerClass: 'X',
    wage: 500000,
    role: 'PLAYER',
    robloxId: '412000000',
    eligibility: 'ELIGIBLE',
    posLock: 'NONE',
    prsScore: 98.4,
    avgRating: 8.9,
    goals: 2,
    assists: 4,
    motms: 1,
    cleanSheets: 0,
    mentions: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 1,
    wins: 1,
    winRate: 100,
    marketCost: 500000,
    availability: 'Signed',
    seasons: 11,
    trophies: 2,
    avatarColors: { skin: '#D49E73', hair: '#1E1E1E', kitPrimary: '#CB3524', kitSecondary: '#FFFFFF' },
    bio: 'Class X playmaker.',
  },
];

const sampleMatches: Match[] = [
  {
    id: 'm1',
    competition: 'Division 1',
    stage: 'GW1',
    gameweek: 1,
    season: 'S11',
    status: 'FT',
    dateLabel: 'GW1',
    homeClubId: 'atletico-madrid',
    homeClubName: 'ATLETICO MADRID',
    homeScore: 9,
    awayClubId: 'bayern-munich',
    awayClubName: 'BAYERN MUNICH',
    awayScore: 2,
    events: [],
    ratings: [],
  },
  {
    id: 'm2',
    competition: 'Division 1',
    stage: 'GW2',
    gameweek: 2,
    season: 'S11',
    status: 'FT',
    dateLabel: 'GW2',
    homeClubId: 'bayern-munich',
    homeClubName: 'BAYERN MUNICH',
    homeScore: 1,
    awayClubId: 'atletico-madrid',
    awayClubName: 'ATLETICO MADRID',
    awayScore: 1,
    events: [],
    ratings: [],
  },
];

const sampleComps: CompetitionInfo[] = [
  {
    slug: 'division-1',
    name: 'Division 1',
    category: 'Top competitions',
    season: 'S11',
    teamsCount: 8,
    leaderClub: 'ATLETICO MADRID',
    accentColor: '#5865F2',
  },
];

test('formatUsd formats ROFI wages and budgets', () => {
  assert.equal(formatUsd(2650000), '$2,650,000');
  assert.equal(formatUsd(550000), '$550,000');
});

test('searchEntities finds players, clubs, and divisions accurately', () => {
  const res = searchEntities('atletico', samplePlayers, sampleClubs, sampleComps);
  assert.ok(res.some((r) => r.kind === 'player' && r.id === 'jessnaldo'));
  assert.ok(res.some((r) => r.kind === 'club' && r.id === 'atletico-madrid'));
  assert.equal(searchEntities('   ', samplePlayers, sampleClubs, sampleComps).length, 0);
});

test('rankPlayers sorts by ovr and assists and filters by division', () => {
  const byOvr = rankPlayers(samplePlayers, 'ovr');
  assert.equal(byOvr[0].id, 'jessnaldo');

  const byAssists = rankPlayers(samplePlayers, 'assists', { division: 'Division 1' });
  assert.equal(byAssists[0].id, 'hermanitosandox777');
});

test('computeLeagueStandings separates divisions and breaks ties by GD', () => {
  const table = computeLeagueStandings(sampleClubs, 'Division 1');
  assert.equal(table.length, 2);
  assert.equal(table[0].club.id, 'atletico-madrid');
  assert.equal(table[0].points, 3);
  assert.equal(table[0].gd, 7);
  assert.equal(table[1].club.id, 'bayern-munich');
  assert.equal(table[1].gd, 5);
});

test('computeClubH2H aggregates wins, draws, and goals across home and away legs', () => {
  const h2h = computeClubH2H('atletico-madrid', 'bayern-munich', sampleMatches);
  assert.equal(h2h.clubAWins, 1);
  assert.equal(h2h.draws, 1);
  assert.equal(h2h.clubBWins, 0);
  assert.equal(h2h.clubAGoals, 10);
  assert.equal(h2h.clubBGoals, 3);
});

test('validateSquadBudget computes ROFI wage cap ($2,650,000) and average OVR', () => {
  const ok = validateSquadBudget([samplePlayers[0], samplePlayers[1], null], 2650000);
  assert.equal(ok.totalCost, 1050000);
  assert.equal(ok.remaining, 1600000);
  assert.equal(ok.isOverBudget, false);
  assert.equal(ok.filledCount, 2);
  assert.equal(ok.avgScore, 91.0);

  const over = validateSquadBudget([samplePlayers[0], samplePlayers[1]], 1000000);
  assert.equal(over.isOverBudget, true);
  assert.equal(over.remaining, -50000);
});

test('filterActivityFeed separates Global vs Following streams', () => {
  const events: ActivityItem[] = [
    { id: '1', type: 'comment', actorId: 'jessnaldo', actorName: 'jessnaldo', timeAgo: '1d ago' },
    { id: '2', type: 'comment', actorId: 'other', actorName: 'other', timeAgo: '2d ago' },
  ];
  assert.equal(filterActivityFeed(events, 'global', ['jessnaldo']).length, 2);
  assert.equal(filterActivityFeed(events, 'following', ['jessnaldo']).length, 1);
});

test('getRatingTone assigns semantic tiers correctly', () => {
  assert.equal(getRatingTone(8.1).label, 'MOTM Tier');
  assert.equal(getRatingTone(7.7).label, 'Strong');
  assert.equal(getRatingTone(6.5).label, 'Solid');
  assert.equal(getRatingTone(5.4).label, 'Below Avg');
});

test('applyPlayerOverrides preserves unassigned positions/cards and applies admin edits cleanly', () => {
  const unassigned: Player[] = samplePlayers.map((p) => ({ ...p, position: '' }));
  const baseline = applyPlayerOverrides(unassigned, sampleClubs, {});
  assert.equal(baseline[0].position, '');
  assert.deepEqual(baseline[0].playStyles, []);
  assert.deepEqual(baseline[0].cards, []);

  const updated = applyPlayerOverrides(unassigned, sampleClubs, {
    jessnaldo: {
      position: 'CAM',
      goals: 5,
      assists: 4,
      ovr: 94,
      playStyles: [{ id: 'ps-1', name: 'Incisive Pass', tier: 'Plus+', category: 'Passing' }],
      cards: [
        {
          id: 'c-1',
          title: 'TOTW 1',
          edition: 'totw',
          ovr: 94,
          positionLabel: 'CAM',
          pac: 92,
          sho: 91,
          pas: 95,
          dri: 94,
          def: 72,
          phy: 80,
        },
      ],
    },
  });

  const j = updated.find((p) => p.id === 'jessnaldo')!;
  assert.equal(j.position, 'CAM');
  assert.equal(j.ovr, 94);
  assert.equal(j.goals, 5);
  assert.equal(j.playStyles?.length, 1);
  assert.equal(j.playStyles?.[0].tier, 'Plus+');
  assert.equal(j.cards?.length, 1);
  assert.equal(j.cards?.[0].edition, 'totw');
  assert.equal(j.prsScore, j.avgRating ?? 0);
});

test('computeTeamAverageRating returns null when unrated and exact mean when rated', () => {
  const unrated: MatchLineupPlayer[] = [
    {
      playerId: 'p1',
      username: 'p1',
      clubId: 'atletico-madrid',
      position: 'GK',
      rating: null,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      isMotm: false,
      mention: false,
    },
  ];
  assert.equal(computeTeamAverageRating([]), null);
  assert.equal(computeTeamAverageRating(unrated), null);

  const mixed: MatchLineupPlayer[] = [
    ...unrated,
    {
      playerId: 'p2',
      username: 'p2',
      clubId: 'atletico-madrid',
      position: 'ST',
      rating: 8.5,
      goals: 1,
      assists: 0,
      cleanSheets: 0,
      isMotm: true,
      mention: false,
    },
    {
      playerId: 'p3',
      username: 'p3',
      clubId: 'atletico-madrid',
      position: 'CM',
      rating: 7.5,
      goals: 0,
      assists: 1,
      cleanSheets: 0,
      isMotm: false,
      mention: false,
    },
  ];
  assert.equal(computeTeamAverageRating(mixed), 8);
});

test('getPitchCoordinates places home left (<50) and away right (>50) with distinct coordinates', () => {
  const makePlayers = (count: number, clubId: string): MatchLineupPlayer[] =>
    Array.from({ length: count }, (_, i) => ({
      playerId: `${clubId}-${i}`,
      username: `user${i}`,
      clubId,
      position: i === 0 ? 'GK' : i < 4 ? 'CB' : i < 7 ? 'CM' : 'ST',
      rating: null,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      isMotm: false,
      mention: false,
    }));

  const homeNodes = getPitchCoordinates(makePlayers(9, 'atletico-madrid'), 'home');
  const awayNodes = getPitchCoordinates(makePlayers(9, 'bayern-munich'), 'away');

  assert.equal(homeNodes.length, 9);
  assert.equal(awayNodes.length, 9);
  assert.ok(homeNodes.every((n) => n.xPercent > 0 && n.xPercent < 50));
  assert.ok(awayNodes.every((n) => n.xPercent > 50 && n.xPercent < 100));

  const homeKeys = new Set(homeNodes.map((n) => `${n.xPercent}:${n.yPercent}`));
  const awayKeys = new Set(awayNodes.map((n) => `${n.xPercent}:${n.yPercent}`));
  assert.equal(homeKeys.size, 9);
  assert.equal(awayKeys.size, 9);
});

test('reconcileMatchesAndPlayers keeps unplayed players null and syncs lineup stats/ratings optionally', () => {
  const cleanPlayers: Player[] = samplePlayers.map((p) =>
    p.id === 'jessnaldo'
      ? { ...p, avgRating: null, matchesPlayed: 0, wins: 0, winRate: 0, goals: 0, assists: 0 }
      : p
  );

  // 1. Unplayed player stays null with 0 games
  const idle = reconcileMatchesAndPlayers(cleanPlayers, sampleClubs, sampleMatches, {}, {});
  const idleJ = idle.players.find((p) => p.id === 'jessnaldo')!;
  assert.equal(idleJ.avgRating, null);
  assert.equal(idleJ.matchesPlayed, 0);

  // 2. Added to lineup WITHOUT rating -> 1 game played, avgRating stays null
  const unratedRes = reconcileMatchesAndPlayers(
    cleanPlayers,
    sampleClubs,
    sampleMatches,
    {
      m1: {
        syncPlayerStats: true,
        homeLineup: [
          {
            playerId: 'jessnaldo',
            username: 'jessnaldo',
            clubId: 'atletico-madrid',
            position: 'ST',
            rating: null,
            goals: 0,
            assists: 0,
            cleanSheets: 0,
            isMotm: false,
            mention: false,
          },
        ],
      },
    },
    {}
  );
  const unratedJ = unratedRes.players.find((p) => p.id === 'jessnaldo')!;
  assert.equal(unratedJ.matchesPlayed, 1);
  assert.equal(unratedJ.wins, 1);
  assert.equal(unratedJ.winRate, 100);
  assert.equal(unratedJ.avgRating, null);

  // 3. Added with rating 8.8, 2 goals, MOTM & sync enabled -> season stats update
  const ratedRes = reconcileMatchesAndPlayers(
    cleanPlayers,
    sampleClubs,
    sampleMatches,
    {
      m1: {
        syncPlayerStats: true,
        homeLineup: [
          {
            playerId: 'jessnaldo',
            username: 'jessnaldo',
            clubId: 'atletico-madrid',
            position: 'ST',
            rating: 8.8,
            goals: 2,
            assists: 1,
            cleanSheets: 0,
            isMotm: true,
            mention: false,
          },
        ],
      },
    },
    {}
  );
  const ratedJ = ratedRes.players.find((p) => p.id === 'jessnaldo')!;
  assert.equal(ratedJ.avgRating, 8.8);
  assert.equal(ratedJ.goals, 2);
  assert.equal(ratedJ.assists, 1);
  assert.equal(ratedJ.motms, 1);

  // 4. syncPlayerStats: false leaves player season goal/assist/motm counts untouched
  const unsyncedRes = reconcileMatchesAndPlayers(
    cleanPlayers,
    sampleClubs,
    sampleMatches,
    {
      m1: {
        syncPlayerStats: false,
        homeLineup: [
          {
            playerId: 'jessnaldo',
            username: 'jessnaldo',
            clubId: 'atletico-madrid',
            position: 'ST',
            rating: 9.1,
            goals: 4,
            assists: 0,
            cleanSheets: 0,
            isMotm: true,
            mention: false,
          },
        ],
      },
    },
    {}
  );
  const unsyncedJ = unsyncedRes.players.find((p) => p.id === 'jessnaldo')!;
  assert.equal(unsyncedJ.goals, 0);
  assert.equal(unsyncedJ.motms, 0);
});
