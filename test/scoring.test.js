import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playingHandicap, strokesPerHole, stablefordPoints, resolveHole, victimOf, markerOf, leaderboard, visibility, RAYA } from '../js/scoring.js';
import { COURSE } from '../js/course.js';

test('playing handicap WHS 100%', () => {
  assert.equal(playingHandicap(20, 'M'), 20); // 20*120/113 - 1.2 = 20.04
  assert.equal(playingHandicap(20, 'F'), 23); // 20*128/113 + 0.2 = 22.86
  assert.equal(playingHandicap(0, 'M'), -1);
  assert.equal(playingHandicap(null, 'M'), null);
});

test('strokes per hole', () => {
  const s18 = strokesPerHole(18);
  assert.ok(s18.every((x) => x === 1));
  const s20 = strokesPerHole(20);
  assert.equal(s20.reduce((a, b) => a + b, 0), 20);
  assert.equal(s20[COURSE.si.indexOf(1)], 2);
  assert.equal(s20[COURSE.si.indexOf(2)], 2);
  assert.equal(s20[COURSE.si.indexOf(3)], 1);
  const s40 = strokesPerHole(40);
  assert.equal(s40.reduce((a, b) => a + b, 0), 40);
  const sPlus = strokesPerHole(-1);
  assert.equal(sPlus.reduce((a, b) => a + b, 0), -1);
  assert.equal(sPlus[COURSE.si.indexOf(18)], -1);
});

test('stableford', () => {
  assert.equal(stablefordPoints(4, 4, 0), 2);
  assert.equal(stablefordPoints(4, 4, 1), 3);
  assert.equal(stablefordPoints(9, 4, 1), 0);
  assert.equal(stablefordPoints(RAYA, 4, 1), 0);
});

test('resolve + conflict', () => {
  assert.deepEqual(resolveHole({ self: 5 }), { value: 5, conflict: false });
  assert.deepEqual(resolveHole({ self: 5, marker: 6 }), { value: 6, conflict: true });
  assert.deepEqual(resolveHole({ marker: RAYA }), { value: RAYA, conflict: false });
});

test('circular marking', () => {
  const groups = [{ order: ['a', 'b', 'c'] }];
  assert.equal(victimOf('a', groups), 'b');
  assert.equal(victimOf('c', groups), 'a');
  assert.equal(markerOf('a', groups), 'c');
});

test('leaderboard tie -> lower hcp', () => {
  const players = [
    { id: 'x', name: 'X', gender: 'M', hcp: 10 },
    { id: 'y', name: 'Y', gender: 'M', hcp: 5 },
  ];
  const scores = { x: { holes: { 1: { self: 5 } } }, y: { holes: { 1: { self: 5 } } } };
  // x ph 10 -> stroke on SI8 hole 1 -> 3 pts; y ph 4 -> no stroke -> 2 pts
  let lb = leaderboard(players, scores);
  assert.equal(lb[0].player.id, 'x');
  scores.y.holes[1].self = 4;
  lb = leaderboard(players, scores);
  assert.equal(lb[0].player.id, 'y'); // 3 vs 3 -> lower hcp y
});

test('blackout after 15 holes hides other groups', () => {
  const card = (id, thru) => ({ player: { id }, thru });
  const groups = [{ order: ['a', 'b'] }, { order: ['c'] }];
  const cards = [card('a', 15), card('b', 9), card('c', 14)];
  const a = visibility(cards, 'a', groups, false);
  assert.deepEqual(['a', 'b', 'c'].map(a.canSee), [true, true, false]);
  assert.equal(visibility(cards, 'c', groups, false).canSee('a'), true); // c has 14
  assert.equal(visibility(cards, null, groups, false).canSee('a'), false); // spectator
  assert.equal(visibility(cards, 'a', groups, true).canSee('c'), true); // admin reveal
});
