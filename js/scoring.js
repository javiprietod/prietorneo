// Pure scoring logic. No DOM, no Firebase: testable with `node --test`.
import { COURSE, TOTAL_PAR } from './course.js';

export const RAYA = 'R'; // picked up / no score -> 0 Stableford points

// WHS playing handicap at 100%: index * slope/113 + (CR - par), rounded.
export function playingHandicap(index, gender) {
  if (index === null || index === undefined || index === '' || Number.isNaN(Number(index))) return null;
  const tee = COURSE.tees[gender] || COURSE.tees.M;
  const raw = Number(index) * (tee.slope / 113) + (tee.cr - TOTAL_PAR);
  return Math.round(raw);
}

// Strokes received on each hole (array of 18). Plus handicaps give strokes back from SI 18 up.
export function strokesPerHole(ph) {
  if (ph === null) return COURSE.si.map(() => 0);
  if (ph >= 0) {
    const base = Math.floor(ph / 18);
    const extra = ph % 18;
    return COURSE.si.map((si) => base + (si <= extra ? 1 : 0));
  }
  const give = -ph;
  const base = Math.floor(give / 18);
  const extra = give % 18;
  return COURSE.si.map((si) => -(base + (si > 18 - extra ? 1 : 0)));
}

export function stablefordPoints(gross, par, strokes) {
  if (gross === RAYA || gross === null || gross === undefined) return 0;
  return Math.max(0, par + strokes - gross + 2);
}

// Each hole entry: { self, marker } where each is number | 'R' | undefined.
// Official value = marker's if present, else player's own. Discrepancy when both present and differ.
export function resolveHole(entry) {
  if (!entry) return { value: undefined, conflict: false };
  const { self, marker } = entry;
  const has = (v) => v !== undefined && v !== null;
  const value = has(marker) ? marker : has(self) ? self : undefined;
  const conflict = has(self) && has(marker) && self !== marker;
  return { value, conflict };
}

// Circular marking inside a group: order[i] marks order[i+1], last marks first.
export function victimOf(playerId, groups) {
  const g = groups.find((gr) => gr.order.includes(playerId));
  if (!g || g.order.length < 2) return null;
  const i = g.order.indexOf(playerId);
  return g.order[(i + 1) % g.order.length];
}

export function markerOf(playerId, groups) {
  const g = groups.find((gr) => gr.order.includes(playerId));
  if (!g || g.order.length < 2) return null;
  const i = g.order.indexOf(playerId);
  return g.order[(i - 1 + g.order.length) % g.order.length];
}

export function groupOf(playerId, groups) {
  return groups.find((gr) => gr.order.includes(playerId)) || null;
}

// Full card for one player.
export function playerCard(player, holesMap = {}) {
  const ph = playingHandicap(player.hcp, player.gender);
  const strokes = strokesPerHole(ph);
  const holes = COURSE.par.map((par, i) => {
    const n = i + 1;
    const { value, conflict } = resolveHole(holesMap[n]);
    const played = value !== undefined;
    const pts = played ? stablefordPoints(value, par, strokes[i]) : null;
    return { n, par, si: COURSE.si[i], strokes: strokes[i], value, conflict, played, pts };
  });
  const played = holes.filter((h) => h.played);
  const points = played.reduce((a, h) => a + h.pts, 0);
  const gross = played.every((h) => h.value !== RAYA) ? played.reduce((a, h) => a + h.value, 0) : null;
  const thru = played.length;
  // "Last hole" = highest hole number played (everyone starts on 1).
  const last = played.length ? played[played.length - 1] : null;
  const conflicts = holes.filter((h) => h.conflict).map((h) => h.n);
  return { player, ph, strokes, holes, points, gross, thru, last, conflicts };
}

// Leaderboard: points desc, tie -> lower handicap index wins, then name.
export function leaderboard(players, scores) {
  const cards = players.map((p) => playerCard(p, (scores[p.id] && scores[p.id].holes) || {}));
  cards.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const ha = a.player.hcp ?? 99;
    const hb = b.player.hcp ?? 99;
    if (ha !== hb) return ha - hb;
    return a.player.name.localeCompare(b.player.name, 'es');
  });
  cards.forEach((c, i) => {
    c.pos = i + 1;
  });
  return cards;
}

// Suspense: once you have played 15 holes you only see your own group's points.
// Spectators lose sight as soon as anyone reaches 15. Admin can reveal everything again.
export const BLACKOUT_HOLES = 15;
export function visibility(cards, meId, groups, reveal) {
  const thru = (c) => c.thru >= BLACKOUT_HOLES;
  const mine = cards.find((c) => c.player.id === meId);
  const blackout = !reveal && (mine ? thru(mine) : cards.some(thru));
  const own = new Set(mine ? (groupOf(meId, groups)?.order || [meId]) : []);
  return { blackout, canSee: (id) => !blackout || own.has(id) };
}

export function resultName(gross, par) {
  if (gross === RAYA) return 'Raya';
  if (gross === 1) return 'Hoyo en uno';
  const d = gross - par;
  return { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Doble bogey', 3: 'Triple bogey' }[d] || (d < 0 ? `${d}` : `+${d}`);
}
