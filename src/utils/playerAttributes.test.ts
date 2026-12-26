import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAttributeGroups,
  resolveEffectivePosition,
  resolvePlayerAttributes,
} from './playerAttributes.ts';
import type { Player } from '../types/prs.ts';

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: 'test-player',
    username: 'testplayer',
    robloxId: '123',
    clubId: 'atletico-madrid',
    clubName: 'ATLETICO MADRID',
    division: 'Division 1',
    position: '',
    nationality: 'ROFI',
    ovr: 85,
    playerClass: 'S',
    wage: 300000,
    marketCost: 300000,
    role: 'PLAYER',
    posLock: 'NONE',
    eligibility: 'ELIGIBLE',
    availability: 'Signed',
    goals: 0,
    assists: 0,
    motms: 0,
    cleanSheets: 0,
    mentions: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    wins: 0,
    winRate: 0,
    seasons: 11,
    trophies: 0,
    avatarColors: {
      skin: '#D9B18E',
      hair: '#18181B',
      kitPrimary: '#FFFFFF',
      kitSecondary: '#18181B',
    },
    avgRating: null,
    prsScore: 85,
    bio: '',
    ...overrides,
  };
}

test('unlocked FLEX player attributes stay centered on their OVR (media)', () => {
  const player = makePlayer({ ovr: 86, position: '', posLock: 'NONE' });
  const res = resolvePlayerAttributes(player);
  assert.equal(res.source, 'ovr');
  assert.equal(res.effectivePosition, null);
  assert.equal(res.posLocked, false);
  for (const val of Object.values(res.categories)) {
    assert.ok(val >= 84 && val <= 88, `Expected unlocked category near 86 OVR, got ${val}`);
  }
});

test('posLock ST boosts shooting and HEA/MOSS while lowering defending', () => {
  const st = resolvePlayerAttributes(makePlayer({ ovr: 84, posLock: 'ST' }));
  assert.equal(st.source, 'poslock');
  assert.equal(st.effectivePosition, 'ST');
  assert.equal(st.posLocked, true);
  assert.ok(st.categories.sho > st.categories.def);
  assert.ok(st.categories.pac > 84);
  assert.ok(st.categories.def < 70);
});

test('posLock CB boosts defending, HEA/MOSS, and INT while lowering shooting', () => {
  const cb = resolvePlayerAttributes(makePlayer({ ovr: 84, posLock: 'cb lock' }));
  assert.equal(cb.effectivePosition, 'CB');
  assert.equal(cb.posLocked, true);
  assert.ok(cb.categories.def > 87);
  assert.ok(cb.categories.pac > 87);
  assert.ok(cb.categories.phy > 86);
  assert.ok(cb.categories.sho < 70);
});

test('resolveEffectivePosition prioritizes posLock over position', () => {
  assert.equal(resolveEffectivePosition({ posLock: 'GK', position: 'ST' }), 'GK');
  assert.equal(resolveEffectivePosition({ posLock: 'NONE', position: 'CAM' }), 'CAM');
  assert.equal(resolveEffectivePosition({ posLock: 'FLEX', position: '' }), null);
});

test('GK uses authentic goalkeeper groups and balanced OVR stats', () => {
  const groups = getAttributeGroups(true);
  assert.deepEqual(
    groups.map((g) => g.shortLabel),
    ['DIV', 'HAN', 'KIC', 'REF', 'SPE', 'POS']
  );
  const gk = resolvePlayerAttributes(makePlayer({ ovr: 86, position: 'GK', posLock: 'GK' }));
  assert.equal(gk.effectivePosition, 'GK');
  assert.ok(gk.categories.pac >= 85 && gk.categories.pac <= 90, `DIV expected ~87, got ${gk.categories.pac}`);
  assert.ok(gk.categories.sho >= 84 && gk.categories.sho <= 89, `HAN expected ~86, got ${gk.categories.sho}`);
  assert.ok(gk.categories.dri >= 86 && gk.categories.dri <= 91, `REF expected ~88, got ${gk.categories.dri}`);
  assert.ok(gk.categories.phy >= 85 && gk.categories.phy <= 90, `POS expected ~87, got ${gk.categories.phy}`);
  assert.ok(gk.categories.def >= 75 && gk.categories.def <= 82, `SPE expected ~78, got ${gk.categories.def}`);
});
