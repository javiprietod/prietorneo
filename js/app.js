import { COURSE, TOTAL_PAR } from './course.js';
import {
  RAYA, playingHandicap, strokesPerHole, stablefordPoints, resolveHole, victimOf, markerOf, groupOf,
  playerCard, leaderboard, resultName, visibility,
} from './scoring.js';
import { createStore } from './store.js';
import { TOURNAMENT, ADMIN_PASSWORD_SHA256 } from './config.js';

// ── State ────────────────────────────────────────────────────────────────
const $app = document.getElementById('app');
const $sheet = document.createElement('div');
$sheet.id = 'sheet-root';
document.body.appendChild($sheet);
let S = null; // latest data from store
const ui = {
  tab: 'clasificacion',
  hole: null, // selected hole in Apuntar (null = auto)
  sheet: null, // { type, ... }
  openHole: null, // expanded hole in Campo
  admin: sessionStorage.getItem('prietorneo-admin') === '1',
  toast: null,
};
const prefs = {
  get me() { return localStorage.getItem('prietorneo-me'); },
  set me(v) { v ? localStorage.setItem('prietorneo-me', v) : localStorage.removeItem('prietorneo-me'); },
  get viewer() { return localStorage.getItem('prietorneo-viewer') === '1'; },
  set viewer(v) { localStorage.setItem('prietorneo-viewer', v ? '1' : '0'); },
  get seenCover() { return localStorage.getItem('prietorneo-cover') === '1'; },
  set seenCover(v) { localStorage.setItem('prietorneo-cover', v ? '1' : '0'); },
};

// Never leave people stuck on "Cargando…": after 12 s offer a retry.
function loadingProblem(msg) {
  if (S) return;
  $app.innerHTML = `<div class="loading"><div style="text-align:center;padding:24px">Prietorneo
    <small style="margin:12px 0 18px">${msg}</small>
    <button class="btn gold" onclick="location.reload()">Reintentar</button></div></div>`;
}
const loadTimer = setTimeout(() => loadingProblem('Está tardando mucho. Comprueba la conexión y reintenta.'), 12000);
window.addEventListener('prietorneo-error', (e) => loadingProblem('No se pudo conectar: ' + e.detail));

let store;
try {
  store = await createStore();
} catch (e) {
  loadingProblem('Error al arrancar: ' + e.message);
  throw e;
}

// ── Helpers ──────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// First name, or full name when two players share it (two Javiers).
const firstName = (p) => {
  if (!p) return '';
  const f = p.name.split(' ')[0];
  return S.players.some((q) => q.id !== p.id && q.name.split(' ')[0] === f) ? p.name : f;
};
const player = (id) => S.players.find((p) => p.id === id);
const groups = () => (S.meta && S.meta.groups) || [];
const holesOf = (id) => (S.scores[id] && S.scores[id].holes) || {};
const ord = (n) => `${n}º`;
const fmtVal = (v) => (v === RAYA ? '—' : v ?? '');
// Handicap locks once the player has recorded their own first hole.
const hasStarted = (id) => Object.values(holesOf(id)).some((h) => h && h.self !== undefined);
const vibrate = () => navigator.vibrate && navigator.vibrate(12);
const dots = (n) => (n > 0 ? '●'.repeat(n) : n < 0 ? '−'.repeat(-n) : '');
const parseHcp = (str) => {
  const v = parseFloat(String(str).replace(',', '.'));
  return Number.isFinite(v) && v >= -10 && v <= 54 ? Math.round(v * 10) / 10 : null;
};
const sortedPlayers = () => [...S.players].sort((a, b) => a.name.localeCompare(b.name, 'es'));

const I = {
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22V3l12 5-12 5"/><path d="M3 22h8"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
};

// ── Derived data ─────────────────────────────────────────────────────────
function board(scores = S.scores) {
  return leaderboard(S.players, scores);
}

// What this phone is allowed to see right now. The admin panel always sees everything.
function view(lb = board()) {
  if (ui.admin && ui.tab === 'admin') return { blackout: false, canSee: () => true };
  const me = prefs.me && player(prefs.me) ? prefs.me : null;
  return visibility(lb, me, groups(), S.meta?.reveal);
}

// Movement arrows: compare against positions last seen on this phone.
function trackArrows(lb) {
  if (!lb.some((c) => c.thru > 0)) return {};
  const last = JSON.parse(localStorage.getItem('prietorneo-lastpos') || '{}');
  const arrows = JSON.parse(localStorage.getItem('prietorneo-arrows') || '{}');
  lb.forEach((c) => {
    const id = c.player.id;
    if (last[id] && last[id] !== c.pos) arrows[id] = c.pos < last[id] ? 'up' : 'down';
    last[id] = c.pos;
  });
  localStorage.setItem('prietorneo-lastpos', JSON.stringify(last));
  localStorage.setItem('prietorneo-arrows', JSON.stringify(arrows));
  return arrows;
}

// Next hole where I still owe an entry (mine or my victim's).
function nextPendingHole(me) {
  const victim = victimOf(me, groups());
  for (let h = 1; h <= 18; h++) {
    const mine = holesOf(me)[h];
    const vic = victim ? holesOf(victim)[h] : null;
    const selfDone = mine && mine.self !== undefined;
    const vicDone = !victim || (vic && vic.marker !== undefined);
    if (!selfDone || !vicDone) return h;
  }
  return 18;
}

// ── Feed events (written by whoever records the score) ───────────────────
function predictScores(pid, hole, role, value) {
  const s = structuredClone(S.scores);
  const holes = ((s[pid] ||= { holes: {} }).holes ||= {});
  const h = (holes[hole] ||= {});
  if (role === 'both') {
    if (value === null) delete holes[hole];
    else holes[hole] = { self: value, marker: value };
  } else if (value === null) delete h[role];
  else h[role] = value;
  return s;
}

async function postEvents(before, after, pid, hole) {
  const p = player(pid);
  if (!p) return;
  const honoree = TOURNAMENT.honoree;
  const par = COURSE.par[hole - 1];
  const b = resolveHole((before[pid]?.holes || {})[hole]).value;
  const a = resolveHole((after[pid]?.holes || {})[hole]).value;
  const events = [];
  if (b === undefined && typeof a === 'number') {
    const d = a - par;
    if (a === 1) events.push({ kind: 'ace', icon: '🎯', text: `¡HOYO EN UNO de ${p.name} en el ${hole}!` });
    else if (d <= -3) events.push({ kind: 'albatros', icon: '🦅', text: `¡Albatros de ${p.name} en el ${hole}!` });
    else if (d === -2) events.push({ kind: 'eagle', icon: '🦅', text: `¡Eagle de ${p.name} en el ${hole}!` });
    else if (d === -1) events.push({ kind: 'birdie', icon: '🐦', text: `Birdie de ${p.name} en el ${hole}` });
    else if (d === 0 && pid === honoree) events.push({ kind: 'par', icon: '⛳', text: `${firstName(p)} hace par en el ${hole}` });
  }
  const lbB = board(before);
  const lbA = board(after);
  if (lbA.some((c) => c.thru > 0)) {
    const hB = lbB.find((c) => c.player.id === honoree);
    const hA = lbA.find((c) => c.player.id === honoree);
    if (hB && hA && hA.thru > 0 && hA.pos !== hB.pos) {
      events.push(hA.pos < hB.pos
        ? { kind: 'honoree', icon: '📈', text: `${firstName(hA.player)} sube al ${ord(hA.pos)} puesto (${hA.points} pts)` }
        : { kind: 'honoree', icon: '📉', text: `${firstName(hA.player)} baja al ${ord(hA.pos)} puesto (${hA.points} pts)` });
    }
    if (lbA[0].thru > 0 && lbB[0].player.id !== lbA[0].player.id) {
      events.push({ kind: 'leader', icon: '👑', text: `${lbA[0].player.name} se pone líder con ${lbA[0].points} pts` });
    }
  }
  for (const e of events) await store.addFeed({ ...e, playerId: pid, hole });
}

async function saveScore(pid, hole, role, value) {
  const before = S.scores;
  const after = predictScores(pid, hole, role, value);
  const write = role === 'both' ? store.setHoleBoth(pid, hole, value) : store.setScore(pid, hole, role, value);
  write.catch((e) => toast('Error guardando: ' + e.message));
  postEvents(before, after, pid, hole).catch(console.error);
  return after;
}

// ── Rendering ────────────────────────────────────────────────────────────
let renderPending = false;
// force=true for renders caused by the user's own action; realtime updates wait while typing.
function render(force = false) {
  if (!S) return;
  const ae = document.activeElement;
  if (force && ae && ae !== document.body) ae.blur();
  else if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) {
    renderPending = true; // don't clobber an input being edited
    return;
  }
  renderPending = false;
  const lb = board();
  const arrows = trackArrows(lb);
  const me = prefs.me && player(prefs.me) ? prefs.me : null;

  if (!prefs.seenCover || (!me && !prefs.viewer && ui.tab !== 'admin')) document.documentElement.classList.remove('noscroll');
  if (!prefs.seenCover) {
    $app.innerHTML = viewCover();
    renderSheet(lb);
    return;
  }
  if (!me && !prefs.viewer && ui.tab !== 'admin') {
    $app.innerHTML = viewWelcome();
    renderSheet(lb);
    return;
  }

  let body = '';
  if (ui.tab === 'clasificacion') body = viewLeaderboard(lb, arrows, me);
  else if (ui.tab === 'apuntar') body = viewEntry(me);
  else if (ui.tab === 'partida') body = viewGroup(me, lb);
  else if (ui.tab === 'campo') body = viewCourse(me);
  else if (ui.tab === 'admin') body = viewAdmin(lb);

  const fit = ui.tab === 'apuntar';
  document.documentElement.classList.toggle('noscroll', fit);
  $app.innerHTML = `
    ${viewTopbar(lb, me)}
    <main class="${fit ? 'fit' : ''}">${body}</main>
    ${ui.tab === 'admin' ? '' : viewNav(me)}
    ${ui.toast ? `<div class="toast">${esc(ui.toast)}</div>` : ''}
`;
  renderSheet(lb);
  // Preload next hole map so it shows instantly on the course.
  if (fit && ui.hole && ui.hole < 18) new Image().src = COURSE.holeImage(ui.hole + 1);
}

function viewCover() {
  const ded = (S.meta && S.meta.dedication) || TOURNAMENT.dedication;
  return `
  <div class="cover">
    <div>
      <div class="eyebrow">${esc(COURSE.name)} · ${esc(TOURNAMENT.date)}</div>
      <h1>${esc(TOURNAMENT.name)}</h1>
    </div>
    <div>
      <div class="rule"></div>
      <p class="dedication">${esc(ded)}</p>
      <button class="btn gold" data-action="enter">Entrar al torneo</button>
    </div>
  </div>`;
}

function viewWelcome() {
  return `
  <div class="topbar"><div class="row"><div class="brand">Prieto<span>rneo</span></div></div></div>
  <main>
    <div class="section-title"><h2>¿Quién eres?</h2></div>
    <p class="note">Elige tu nombre para apuntar resultados. Queda guardado en este móvil. Para cambiar, vuelve a la portada desde ajustes.</p>
    <div class="card pick-list">
      ${sortedPlayers().map((p) => `
        <button class="pick" data-action="pick" data-id="${esc(p.id)}">
          <span>${esc(p.name)}<br><small><span class="tee-dot ${p.gender}"></span> ${COURSE.tees[p.gender].name}${p.hcp !== null && p.hcp !== undefined ? ` · Hcp ${p.hcp}` : ''}</small></span>
          <span>›</span>
        </button>`).join('')}
    </div>
    <div style="margin-top:16px"><button class="btn ghost" data-action="viewer">Solo quiero mirar</button></div>
  </main>`;
}

function honoreeLine(c) {
  if (!c) return '';
  if (c.thru === 0) {
    const g = groupOf(c.player.id, groups());
    return g ? `Sale a las <b>${esc(g.time)}</b> · ${esc(g.name)}` : 'Aún no ha salido';
  }
  const last = c.last;
  const lastTxt = last ? `${resultName(last.value, last.par)} en el ${last.n} (${last.pts} pts)` : '';
  if (c.thru === 18) return `<b>Terminado</b> · ${lastTxt}`;
  return `Va por el <b>${c.thru + 1}</b> · ${lastTxt}`;
}

let lastHonoreeSig = null;
function viewTopbar(lb, me) {
  const c = lb.find((x) => x.player.id === TOURNAMENT.honoree);
  const v = view(lb);
  const seen = c && v.canSee(c.player.id);
  const sig = c ? (v.blackout ? `secret|${c.thru}` : `${c.pos}|${c.points}|${c.thru}`) : null;
  const flash = lastHonoreeSig !== null && sig !== lastHonoreeSig;
  lastHonoreeSig = sig;
  return `
  <header class="topbar">
    <div class="row">
      <div class="brand">Prieto<span>rneo</span>${store.mode === 'local' ? '<span class="mode-pill">local</span>' : ''}</div>
      <button class="icon-btn" data-action="settings" aria-label="Ajustes">${I.gear}</button>
    </div>
    ${c ? `
    <button class="honoree-bar ${flash ? 'flash' : ''}" data-action="card" data-id="${esc(c.player.id)}">
      <div class="avatar"></div>
      <div style="min-width:0">
        <div class="who">${esc(c.player.name)}</div>
        <div class="line">${seen ? honoreeLine(c) : `${c.thru === 18 ? '<b>Terminado</b>' : `Va por el <b>${c.thru + 1}</b>`} · resultado secreto`}</div>
      </div>
      <div class="score">
        <div class="pos">${v.blackout ? '🤫' : c.thru ? ord(c.pos) : '–'}</div>
        <div class="pts">${seen ? `${c.points} pts` : ''}</div>
      </div>
    </button>` : ''}
  </header>`;
}

function viewNav(me) {
  const tabs = [
    ['clasificacion', 'Clasificación', I.trophy],
    ['apuntar', 'Apuntar', I.pencil],
    ['partida', me ? 'Mi partida' : 'Partidas', I.users],
    ['campo', 'Campo', I.flag],
  ];
  return `<nav class="bottom-nav">${tabs.map(([id, label, icon]) => `
    <button class="${ui.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}" ${id === 'apuntar' && !me ? 'disabled' : ''}>${icon}<span>${label}</span></button>`).join('')}</nav>`;
}

function viewLeaderboard(lb, arrows, me) {
  const started = lb.some((c) => c.thru > 0);
  const v = view(lb);
  // In blackout: own group first (by points), everyone else alphabetically so order gives nothing away.
  const list = v.blackout
    ? [...lb.filter((c) => v.canSee(c.player.id)),
      ...lb.filter((c) => !v.canSee(c.player.id)).sort((x, y) => x.player.name.localeCompare(y.player.name, 'es'))]
    : lb;
  const rows = list.map((c) => {
    const id = c.player.id;
    const seen = v.canSee(id);
    const ar = v.blackout ? '' : arrows[id];
    const thru = c.thru === 0 ? '–' : c.thru === 18 ? 'F' : c.thru;
    return `
    <button class="lb-row ${id === TOURNAMENT.honoree ? 'honoree' : ''} ${id === me ? 'me' : ''}" data-action="card" data-id="${esc(id)}">
      <span class="pos">${!v.blackout && started && c.thru ? c.pos : '–'}</span>
      <span class="arrow ${ar || ''}">${ar === 'up' ? '▲' : ar === 'down' ? '▼' : ''}</span>
      <span class="name">${esc(c.player.name)}${id === me ? '<span class="tag me">Tú</span>' : ''}${seen && c.conflicts.length ? ' <span class="warn">⚠️</span>' : ''}
        <small><span class="tee-dot ${c.player.gender}"></span> ${c.ph === null ? 'Sin hándicap' : `Juega ${c.ph}`}</small></span>
      <span class="thru c">${thru}</span>
      <span class="pts r">${seen ? c.points : '🤫'}</span>
    </button>`;
  }).join('');
  return `
    <div class="section-title"><h2>Clasificación</h2><span class="meta">Stableford neto</span></div>
    ${v.blackout ? '<div class="secret">🤫 <b>Recta final.</b> Los puntos de las otras partidas son secretos.</div>' : ''}
    <div class="card">
      <div class="lb-head"><span>Pos</span><span></span><span>Jugador</span><span class="c">Hoyo</span><span class="r">Pts</span></div>
      ${rows}
    </div>
    ${viewFeed(v)}`;
}

function viewFeed(v) {
  // In blackout drop rankings and anything about other groups.
  const items = (S.feed || []).filter((f) => !v.blackout || (!['honoree', 'leader'].includes(f.kind) && v.canSee(f.playerId)));
  return `
  <div class="feed">
    <div class="section-title"><h2>Momentos</h2></div>
    <div class="card">
      ${items.length ? items.map((f) => `
        <div class="feed-item"><span class="ic">${esc(f.icon || '⛳')}</span><span>${esc(f.text)}</span>
        <time>${new Date(f.ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</time></div>`).join('')
      : '<div class="empty">Aquí aparecerán birdies, cambios de líder y cómo va Antonio.</div>'}
    </div>
  </div>`;
}

function viewEntry(me) {
  if (!me) return `<div class="empty"><h3>Modo espectador</h3>Para apuntar: ajustes → Ver portada y elige tu nombre.</div>`;
  const g = groupOf(me, groups());
  if (!g) return `<div class="empty"><h3>Sin partida</h3>El organizador aún no te ha asignado partida.</div>`;
  const p = player(me);
  if (p.hcp === null || p.hcp === undefined) {
    return `<div class="empty"><h3>Falta tu hándicap</h3><p>Antes de apuntar necesitamos tu índice.</p>
      <button class="btn" data-action="hcp" data-id="${esc(me)}">Poner hándicap</button></div>`;
  }
  const hole = ui.hole || nextPendingHole(me);
  ui.hole = hole;
  const i = hole - 1;
  const victim = victimOf(me, groups());
  const meters = COURSE.meters[p.gender][i];

  const rows = g.order.map((id) => {
    const q = player(id);
    if (!q) return '';
    const card = playerCard(q, holesOf(id));
    const h = card.holes[i];
    const entry = holesOf(id)[hole] || {};
    const cell = (role, editable) => {
      const v = entry[role];
      const cls = `cell ${h.conflict && v !== undefined ? 'conflict' : ''}`;
      if (editable) {
        return `<button class="${cls} editable ${v === undefined ? 'todo' : ''}" data-action="keypad" data-id="${esc(id)}" data-role="${role}">${v === undefined ? '＋' : fmtVal(v)}</button>`;
      }
      return `<span class="${cls}">${v === undefined ? '·' : fmtVal(v)}</span>`;
    };
    const pts = h.played ? `<b>${h.pts}p</b> · ` : '';
    return `
      <div class="erow ${id === me ? 'me' : ''}">
        <div class="who">
          <div class="nm">${esc(q.name)}</div>
          <div class="tags">${id === me ? '<span class="tag me">Tú</span>' : ''}${id === victim ? '<span class="tag victim">Apuntas a</span>' : ''}<span class="tee-dot ${q.gender}"></span>
            ${h.strokes ? `<span class="strokes-pill ${h.strokes < 0 ? 'neg' : ''}">${h.strokes > 0 ? `+${h.strokes}` : h.strokes}</span>` : ''}
            <span>${pts}${card.points} pts</span></div>
        </div>
        ${cell('self', id === me)}
        ${cell('marker', id === victim)}
      </div>`;
  }).join('');
  const conflicts = g.order
    .map((id) => ({ id, e: holesOf(id)[hole] || {} }))
    .filter(({ e }) => e.self !== undefined && e.marker !== undefined && e.self !== e.marker);
  const conflictLine = conflicts.length
    ? `<div class="conflict-note">⚠️ ${conflicts.map(({ id, e }) => `${esc(firstName(player(id)))}: se apuntó ${fmtVal(e.self)}, su marcador ${fmtVal(e.marker)}`).join(' · ')}. Hablad y corregid.</div>`
    : '';

  return `
    <div class="hole-head">
      <button class="nav" data-action="hole" data-hole="${hole - 1}" ${hole === 1 ? 'disabled' : ''} aria-label="Anterior">${I.left}</button>
      <button class="mid" data-action="holepicker">
        <span class="num">Hoyo ${hole} <span class="caret">▾</span></span>
        <span class="facts">Par ${COURSE.par[i]} · ${meters} m · Hcp ${COURSE.si[i]}</span>
      </button>
      <button class="nav" data-action="hole" data-hole="${hole + 1}" ${hole === 18 ? 'disabled' : ''} aria-label="Siguiente">${I.right}</button>
    </div>
    <div class="card etable">
      <div class="ehead"><span>Jugador</span><span>Propia</span><span>Marcador</span></div>
      ${rows}
    </div>
    ${conflictLine}
    <button class="hole-map" data-action="map" data-hole="${hole}" aria-label="Ver plano del hoyo ${hole}">
      <img src="${COURSE.holeImage(hole)}" alt="Plano del hoyo ${hole}" onerror="this.closest('.hole-map').classList.add('missing')">
      <span class="zoom">⤢</span>
    </button>`;
}

function viewGroup(me, lb) {
  const all = groups();
  const mine = me ? groupOf(me, all) : null;
  const byId = Object.fromEntries(lb.map((c) => [c.player.id, c]));
  const groupCard = (g, isMine) => {
    const chain = isMine && g.order.length > 1
      ? `Apuntas a <b>${esc(firstName(player(victimOf(me, all))))}</b> · Te apunta <b>${esc(firstName(player(markerOf(me, all))))}</b>`
      : '';
    return `
    <div class="card">
      <div class="group-head"><h3>${esc(g.name)}</h3><div class="time">Salida ${esc(g.time)} · Tee del 1</div></div>
      ${chain ? `<div class="chain">${chain}</div>` : ''}
      ${g.order.map((id) => {
        const c = byId[id];
        if (!c) return '';
        const q = c.player;
        const seen = view(lb).canSee(id);
        return `
        <button class="member" data-action="card" data-id="${esc(id)}">
          <div><div style="font-weight:600">${esc(q.name)}${id === me ? ' <span class="tag me">Tú</span>' : ''}</div>
            <div class="sub"><span class="tee-dot ${q.gender}"></span> ${COURSE.tees[q.gender].name} · ${q.hcp === null || q.hcp === undefined ? 'sin hándicap' : `Índice ${q.hcp} · Juega ${c.ph}`}</div></div>
          <div class="thru">${c.thru ? (c.thru === 18 ? 'F' : `${c.thru} h`) : ''}</div>
          <div class="big">${seen ? c.points : '🤫'}</div>
        </button>`;
      }).join('')}
    </div>`;
  };
  const others = all.filter((g) => g !== mine);
  return `
    <div class="section-title"><h2>${mine ? 'Mi partida' : 'Partidas'}</h2></div>
    ${mine ? groupCard(mine, true) : ''}
    ${others.length ? `${mine ? '<div class="section-title" style="margin-top:22px"><h2>Otras partidas</h2></div>' : ''}${others.map((g) => groupCard(g, false)).join('')}` : ''}
    ${!all.length ? '<div class="empty">Partidas aún sin definir.</div>' : ''}`;
}

function viewCourse(me) {
  const p = me ? player(me) : null;
  const gender = p ? p.gender : 'M';
  const tee = COURSE.tees[gender];
  const ph = p ? playingHandicap(p.hcp, p.gender) : null;
  const strokes = strokesPerHole(ph);
  const total = COURSE.meters[gender].reduce((a, b) => a + b, 0);
  const other = gender === 'M' ? 'F' : 'M';
  const rows = COURSE.par.map((par, i) => {
    const n = i + 1;
    const open = ui.openHole === n;
    return `
    <button class="hole-row" data-action="openhole" data-hole="${n}">
      <span class="hn">${n}</span>
      <span class="info"><b>Par ${par}</b> · ${COURSE.meters[gender][i]} m · Hcp ${COURSE.si[i]}<br>
        <span class="tee-dot ${other}"></span> ${COURSE.meters[other][i]} m</span>
      <span class="dots ${strokes[i] < 0 ? 'neg' : ''}">${p && ph !== null ? dots(strokes[i]) : ''}</span>
    </button>
    ${open ? `<div class="card-pad" style="border-bottom:1px solid var(--line)"><img class="hole-img" loading="lazy" alt="Hoyo ${n}" src="${COURSE.holeImage(n)}" onerror="this.replaceWith(Object.assign(document.createElement('p'),{className:'note',textContent:'Plano no disponible'}))"></div>` : ''}`;
  }).join('');
  return `
    <div class="section-title"><h2>${esc(COURSE.name)}</h2><span class="meta">Diseño J.M. Olazábal</span></div>
    <div class="card">
      <div class="course-sum">
        <div><b>${TOTAL_PAR}</b><span>Par</span></div>
        <div><b>${total.toLocaleString('es-ES')}</b><span>Metros</span></div>
        <div><b>${tee.slope}</b><span>Slope</span></div>
      </div>
      <div class="card-pad" style="font-size:.88rem">
        <span class="tee-dot ${gender}"></span> Barras <b>${tee.name.toLowerCase()}</b> · Course rating ${tee.cr}
        ${p && ph !== null ? `<br>Con índice ${p.hcp} juegas con <b>${ph} golpes</b>. ● = golpe que recibes en ese hoyo.` : ''}
      </div>
    </div>
    <div class="card">${rows}</div>
    <p class="note">Toca un hoyo para ver su plano. Datos: web del club y RFEG.</p>`;
}

// ── Admin ────────────────────────────────────────────────────────────────
function viewAdmin(lb) {
  if (!ui.admin) {
    return `
    <div class="section-title"><h2>Administración</h2></div>
    <div class="card card-pad">
      <label class="field"><span>Contraseña</span><input class="input" type="password" id="admin-pass" autocomplete="current-password"></label>
      <button class="btn" data-action="admin-login">Entrar</button>
    </div>
    <div style="margin-top:12px"><button class="btn ghost" data-action="admin-exit">Volver</button></div>`;
  }
  const all = groups();
  const assigned = new Set(all.flatMap((g) => g.order));
  const unassigned = sortedPlayers().filter((p) => !assigned.has(p.id));
  const playersHtml = sortedPlayers().map((p) => `
    <div class="admin-row">
      <input class="input" value="${esc(p.name)}" data-change="p-name" data-id="${esc(p.id)}">
      <select class="input" data-change="p-gender" data-id="${esc(p.id)}">
        <option value="M" ${p.gender === 'M' ? 'selected' : ''}>🟡</option>
        <option value="F" ${p.gender === 'F' ? 'selected' : ''}>🔴</option>
      </select>
      <input class="input" inputmode="decimal" placeholder="Hcp" value="${p.hcp ?? ''}" data-change="p-hcp" data-id="${esc(p.id)}">
      <button class="mini x" data-action="p-del" data-id="${esc(p.id)}">✕</button>
    </div>`).join('');
  const groupsHtml = all.map((g, gi) => `
    <div class="admin-group">
      <div class="top">
        <input class="input" value="${esc(g.name)}" data-change="g-name" data-gi="${gi}">
        <input class="input" type="time" value="${esc(g.time)}" data-change="g-time" data-gi="${gi}">
        <button class="mini x" data-action="g-del" data-gi="${gi}">✕</button>
      </div>
      ${g.order.map((id, k) => `
        <div class="admin-member">
          <span class="n">${k + 1}</span><span>${esc(player(id)?.name || id)}</span>
          <button class="mini" data-action="m-up" data-gi="${gi}" data-k="${k}" ${k === 0 ? 'disabled' : ''}>↑</button>
          <button class="mini" data-action="m-down" data-gi="${gi}" data-k="${k}" ${k === g.order.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="mini x" data-action="m-del" data-gi="${gi}" data-k="${k}">✕</button>
        </div>`).join('')}
      ${unassigned.length ? `<select class="input" style="margin-top:8px" data-change="m-add" data-gi="${gi}">
        <option value="">+ Añadir jugador…</option>${unassigned.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>` : ''}
      <p class="note">${g.order.length > 1 ? g.order.map((id) => esc(firstName(player(id)))).join(' → ') + ' → ' + esc(firstName(player(g.order[0]))) : 'Necesita al menos 2 jugadores.'}</p>
    </div>`).join('');
  return `
    <div class="section-title"><h2>Administración</h2><button class="btn small ghost" data-action="admin-exit">Salir</button></div>
    <p class="note">Modo de datos: <b>${store.mode === 'firebase' ? 'Firebase (en directo)' : 'LOCAL (solo este navegador)'}</b></p>

    <div class="section-title" style="margin-top:18px"><h2 style="font-size:1.15rem">Suspense</h2></div>
    <div class="card card-pad">
      <p class="note" style="margin-top:0">${S.meta?.reveal ? '👀 <b>Todos ven toda la clasificación.</b>' : '🤫 <b>Suspense activado:</b> quien lleva 15 hoyos solo ve los puntos de su partida.'}</p>
      <button class="btn ${S.meta?.reveal ? 'ghost' : 'gold'}" data-action="reveal">${S.meta?.reveal ? 'Volver a ocultar' : 'Enseñar clasificación a todos'}</button>
    </div>

    <div class="section-title" style="margin-top:18px"><h2 style="font-size:1.15rem">Jugadores</h2><span class="meta">Nombre · 🟡 amarillas / 🔴 rojas · índice</span></div>
    <div class="card">${playersHtml}
      <div class="admin-row">
        <input class="input" id="new-name" placeholder="Nuevo jugador">
        <select class="input" id="new-gender"><option value="M">🟡</option><option value="F">🔴</option></select>
        <span></span>
        <button class="mini" data-action="p-add">＋</button>
      </div>
    </div>

    <div class="section-title" style="margin-top:22px"><h2 style="font-size:1.15rem">Partidas</h2><span class="meta">Orden = marcado circular</span></div>
    <div class="card">${groupsHtml || '<div class="empty">Sin partidas</div>'}</div>
    ${unassigned.length ? `<p class="note warn">Sin partida: ${unassigned.map((p) => esc(p.name)).join(', ')}</p>` : ''}
    <div style="margin-top:10px"><button class="btn ghost" data-action="g-add">+ Nueva partida</button></div>

    <div class="section-title" style="margin-top:22px"><h2 style="font-size:1.15rem">Dedicatoria</h2></div>
    <div class="card card-pad">
      <textarea class="input" rows="4" data-change="dedication">${esc((S.meta && S.meta.dedication) || TOURNAMENT.dedication)}</textarea>
    </div>

    <div class="section-title" style="margin-top:22px"><h2 style="font-size:1.15rem">Corregir tarjetas</h2></div>
    <p class="note">Abre una tarjeta y toca un hoyo para fijar el resultado (resuelve discrepancias).</p>
    <div class="card pick-list">${lb.map((c) => `
      <button class="pick" data-action="card" data-id="${esc(c.player.id)}"><span>${esc(c.player.name)} <small>${c.points} pts · ${c.thru} h${c.conflicts.length ? ` · ⚠️ ${c.conflicts.join(', ')}` : ''}</small></span><span>›</span></button>`).join('')}
    </div>

    <div class="section-title" style="margin-top:22px"><h2 style="font-size:1.15rem">Zona peligrosa</h2></div>
    <div class="stack">
      <button class="btn danger" data-action="reset-scores">Borrar todos los resultados</button>
      <button class="btn ghost" data-action="reset-all">Reiniciar todo (jugadores y partidas por defecto)</button>
    </div>`;
}

// ── Sheets ───────────────────────────────────────────────────────────────
let lastSheetKey = null;
function renderSheet(lb) {
  const root = $sheet;
  const sh = ui.sheet;
  if (!sh) {
    root.innerHTML = '';
    lastSheetKey = null;
    return;
  }
  const key = JSON.stringify(sh);
  // Static form sheets: never repaint while open (would wipe what the user is typing).
  if (sh.type === 'hcp' && key === lastSheetKey && root.firstChild) return;
  const noAnim = key === lastSheetKey || (lastSheetKey && JSON.parse(lastSheetKey).type === sh.type);
  lastSheetKey = key;
  let inner = '';
  if (sh.type === 'keypad') inner = sheetKeypad(sh);
  else if (sh.type === 'card') inner = sheetCard(sh, lb);
  else if (sh.type === 'settings') inner = sheetSettings();
  else if (sh.type === 'confirm') inner = sheetConfirm(sh);
  else if (sh.type === 'hcp') inner = sheetHcp(sh);
  else if (sh.type === 'holes') inner = sheetHoles();
  else if (sh.type === 'map') inner = `<img class="map-full" src="${COURSE.holeImage(sh.hole)}" alt="Plano del hoyo ${sh.hole}"><div style="margin-top:12px"><button class="btn ghost" data-action="close">Cerrar</button></div>`;
  root.innerHTML = `
    <div class="sheet-backdrop" data-action="close" ${noAnim ? 'style="animation:none"' : ''}></div>
    <div class="sheet" ${noAnim ? 'style="animation:none"' : ''}><div class="grab"></div>${inner}</div>`;
  if (sh.type === 'hcp') updateHcpPreview();
}

function sheetHoles() {
  const me = prefs.me;
  const g = groupOf(me, groups());
  const victim = victimOf(me, groups());
  const btns = Array.from({ length: 18 }, (_, k) => {
    const h = k + 1;
    const selfDone = holesOf(me)[h]?.self !== undefined;
    const vicDone = !victim || holesOf(victim)[h]?.marker !== undefined;
    const conflict = g && g.order.some((id) => resolveHole(holesOf(id)[h]).conflict);
    const cls = h === ui.hole ? 'cur' : conflict ? 'conflict' : selfDone && vicDone ? 'done' : selfDone || vicDone ? 'half' : '';
    return `<button class="${cls}" data-action="pickhole" data-hole="${h}">${h}<small>Par ${COURSE.par[k]}</small></button>`;
  }).join('');
  return `
    <h3>¿Por qué hoyo vas?</h3>
    <div class="sheet-sub">Verde = apuntado · naranja = discrepancia</div>
    <div class="holes-grid">${btns}</div>`;
}

function sheetKeypad(sh) {
  const p = player(sh.pid);
  if (!p) return '';
  const i = sh.hole - 1;
  const par = COURSE.par[i];
  const strokes = strokesPerHole(playingHandicap(p.hcp, p.gender))[i];
  const entry = holesOf(sh.pid)[sh.hole] || {};
  const cur = sh.role === 'both' ? resolveHole(entry).value : entry[sh.role];
  const nums = sh.ten ? [10, 11, 12, 13, 14, 15, 16, 17, 18] : [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const label = (n) => {
    const pts = stablefordPoints(n, par, strokes);
    const d = n - par;
    const nm = n === 1 ? '¡HIO!' : d === 0 ? 'Par' : d === -1 ? 'Birdie' : d === -2 ? 'Eagle' : d === -3 ? 'Albatros' : d > 0 ? `+${d}` : `${d}`;
    return `${nm} · ${pts}p`;
  };
  return `
    <h3>${esc(p.name)} · Hoyo ${sh.hole}</h3>
    <div class="sheet-sub">Par ${par} · ${strokes > 0 ? `recibe ${strokes} golpe${strokes > 1 ? 's' : ''} ${dots(strokes)}` : strokes < 0 ? `da ${-strokes} golpe` : 'no recibe golpes'}${sh.role === 'both' ? ' · <b>corrección admin</b>' : ''}</div>
    <div class="keypad">
      ${nums.map((n) => `<button class="${n === cur ? 'sel' : n === par ? 'par' : ''}" data-action="key" data-v="${n}">${n}<small>${label(n)}</small></button>`).join('')}
      <button class="alt raya ${cur === RAYA ? 'sel' : ''}" data-action="key" data-v="${RAYA}">Raya<small>0p</small></button>
      <button class="alt" data-action="ten">${sh.ten ? '1–9' : '10+'}</button>
      <button class="alt" data-action="key" data-v="clear" ${cur === undefined ? 'disabled style="opacity:.35"' : ''}>Borrar</button>
    </div>`;
}

function sheetCard(sh, lb) {
  const c = lb.find((x) => x.player.id === sh.pid);
  if (!c) return '<div class="empty">Jugador no encontrado</div>';
  const v = view(lb);
  if (!v.canSee(sh.pid)) {
    return `<div class="empty"><h3>🤫 Secreto</h3><p>La tarjeta de ${esc(c.player.name)} se desvelará más tarde.</p></div>
      <button class="btn ghost" data-action="close">Cerrar</button>`;
  }
  const res = (h) => {
    if (!h.played) return '';
    if (h.value === RAYA) return '—';
    const d = h.value - h.par;
    const cls = d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 1 ? 'bogey' : d >= 2 ? 'double' : '';
    return `<span class="res ${cls}">${h.value}</span>`;
  };
  const row = (h) => `
    <tr class="${h.conflict ? 'conflict' : ''} ${ui.admin ? 'admin-edit' : ''}" ${ui.admin ? `data-action="admin-hole" data-id="${esc(sh.pid)}" data-hole="${h.n}"` : ''}>
      <td>${h.n}</td><td>${h.par}</td><td>${h.si}</td><td class="dots ${h.strokes < 0 ? 'neg' : ''}">${dots(h.strokes)}</td>
      <td class="g">${res(h)}${h.conflict ? ' ⚠️' : ''}</td><td>${h.played ? h.pts : ''}</td>
    </tr>`;
  const sum = (arr, label) => {
    const pl = arr.filter((h) => h.played);
    const g = pl.every((h) => h.value !== RAYA) ? pl.reduce((a, h) => a + h.value, 0) : '—';
    return `<tr class="sum"><td>${label}</td><td>${arr.reduce((a, h) => a + h.par, 0)}</td><td></td><td></td><td>${pl.length ? g : ''}</td><td>${pl.reduce((a, h) => a + h.pts, 0)}</td></tr>`;
  };
  const out = c.holes.slice(0, 9);
  const inn = c.holes.slice(9);
  const p = c.player;
  return `
    <h3>${esc(p.name)}</h3>
    <div class="sheet-sub"><span class="tee-dot ${p.gender}"></span> ${COURSE.tees[p.gender].name} · ${p.hcp === null || p.hcp === undefined ? 'sin hándicap' : `Índice ${p.hcp}`}${ui.admin ? ' · <b>toca un hoyo para corregir</b>' : ''}</div>
    <div class="card-totals">
      <div><b>${v.blackout ? '🤫' : c.thru ? ord(c.pos) : '–'}</b><span>Puesto</span></div>
      <div><b>${c.points}</b><span>Puntos</span></div>
      <div><b>${c.ph ?? '–'}</b><span>Hcp juego</span></div>
    </div>
    <table class="scorecard">
      <thead><tr><th>Hoyo</th><th>Par</th><th>Hcp</th><th>Golpes</th><th>Res.</th><th>Pts</th></tr></thead>
      <tbody>${out.map(row).join('')}${sum(out, 'Ida')}${inn.map(row).join('')}${sum(inn, 'Vuelta')}${sum(c.holes, 'Total')}</tbody>
    </table>
    ${c.conflicts.length ? `<p class="note warn">⚠️ Discrepancia en hoyo ${c.conflicts.join(', ')}: cuenta la del marcador hasta que se corrija.</p>` : ''}
    <div style="margin-top:14px"><button class="btn ghost" data-action="close">Cerrar</button></div>`;
}

function sheetSettings() {
  const me = prefs.me && player(prefs.me);
  return `
    <h3>Ajustes</h3>
    <div class="sheet-sub">${me ? `Eres <b>${esc(me.name)}</b>` : 'Estás en modo espectador'}</div>
    <button class="btn ghost" data-action="show-cover">Ver portada</button>
    <p class="note" style="text-align:center;margin-top:16px">${store.mode === 'firebase' ? 'Conectado en directo' : 'Modo local (sin Firebase)'}</p>`;
}

function sheetConfirm(sh) {
  const p = player(sh.pid);
  if (!p) return '';
  const locked = hasStarted(p.id);
  return `
    <h3>${esc(p.name)}</h3>
    <div class="sheet-sub">Confirma tu hándicap</div>
    <div class="hcp-preview">Índice <b>${p.hcp}</b>Juegas con ${playingHandicap(p.hcp, p.gender)} golpes desde ${COURSE.tees[p.gender].name.toLowerCase()}</div>
    <div class="stack">
      <button class="btn" data-action="confirm" data-id="${esc(p.id)}">Es correcto, entrar</button>
      ${locked ? '<p class="note">Ya has empezado a apuntar: si está mal, avisa al organizador.</p>' : `<button class="btn ghost" data-action="hcp" data-id="${esc(p.id)}">Corregir hándicap</button>`}
      <button class="btn ghost" data-action="close">No soy yo</button>
    </div>`;
}

function sheetHcp(sh) {
  const p = player(sh.pid);
  if (!p) return '';
  return `
    <h3>Tu hándicap</h3>
    <div class="sheet-sub">${esc(p.name)} · <span class="tee-dot ${p.gender}"></span> barras ${COURSE.tees[p.gender].name.toLowerCase()} (slope ${COURSE.tees[p.gender].slope}, CR ${COURSE.tees[p.gender].cr})</div>
    <label class="field"><span>Índice de hándicap</span>
      <input class="input big" id="hcp-input" inputmode="decimal" placeholder="18,4" value="${p.hcp ?? ''}" autocomplete="off"></label>
    <div class="hcp-preview" id="hcp-preview"></div>
    <button class="btn" data-action="hcp-save" data-id="${esc(p.id)}">Guardar</button>
    <p class="note">Podrás cambiarlo hasta que apuntes tu primer hoyo.</p>`;
}

function updateHcpPreview() {
  const inp = document.getElementById('hcp-input');
  const out = document.getElementById('hcp-preview');
  if (!inp || !out || !ui.sheet) return;
  const p = player(ui.sheet.pid);
  const v = parseHcp(inp.value);
  if (v === null) {
    out.innerHTML = 'Escribe tu índice (ej. 18,4)';
    return;
  }
  const ph = playingHandicap(v, p.gender);
  out.innerHTML = `Hándicap de juego<b>${ph} golpes</b>${ph >= 0 ? `Recibes ${Math.floor(ph / 18) ? `${Math.floor(ph / 18)} por hoyo + ` : ''}${ph % 18} extra en los hoyos más difíciles` : 'Das golpes'}`;
}

// ── Toast ────────────────────────────────────────────────────────────────
let toastTimer;
function toast(msg) {
  ui.toast = msg;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    ui.toast = null;
    render();
  }, 2200);
}

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function saveGroups(mut) {
  const gs = structuredClone(groups());
  mut(gs);
  store.saveMeta({ groups: gs });
}

function becomePlayer(id) {
  prefs.me = id;
  prefs.viewer = false;
  ui.hole = null;
  ui.sheet = null;
  ui.tab = 'apuntar';
  toast(`Hola, ${firstName(player(id))} 👋`);
}

// ── Events ───────────────────────────────────────────────────────────────
document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  const id = el.dataset.id;
  switch (a) {
    case 'enter':
      // Coming from the cover always asks who you are.
      prefs.seenCover = true;
      prefs.me = null;
      prefs.viewer = false;
      ui.sheet = null;
      break;
    case 'show-cover':
      prefs.seenCover = false;
      ui.sheet = null;
      break;
    case 'tab':
      ui.tab = el.dataset.tab;
      if (ui.tab === 'apuntar') ui.hole = null;
      window.scrollTo(0, 0);
      break;
    case 'settings':
      ui.sheet = { type: 'settings' };
      break;
    case 'close':
      ui.sheet = null;
      break;
    case 'pick': {
      const p = player(id);
      if (!p) return;
      // Identity is only saved once the handicap is confirmed or entered.
      ui.sheet = { type: p.hcp === null || p.hcp === undefined ? 'hcp' : 'confirm', pid: id };
      break;
    }
    case 'confirm':
      becomePlayer(id);
      break;
    case 'viewer':
      prefs.me = null;
      prefs.viewer = true;
      ui.sheet = null;
      ui.tab = 'clasificacion';
      break;
    case 'hcp':
      ui.sheet = { type: 'hcp', pid: id };
      break;
    case 'hcp-save': {
      const v = parseHcp(document.getElementById('hcp-input').value);
      if (v === null) return toast('Índice no válido');
      if (hasStarted(id) && !ui.admin) return toast('Ya has empezado: habla con el organizador');
      store.updatePlayer(id, { hcp: v });
      if (prefs.me === id) {
        ui.sheet = null;
        toast('Hándicap guardado');
      } else becomePlayer(id);
      break;
    }
    case 'hole': {
      const h = Number(el.dataset.hole);
      if (h >= 1 && h <= 18) ui.hole = h;
      break;
    }
    case 'holepicker':
      ui.sheet = { type: 'holes' };
      break;
    case 'pickhole':
      ui.hole = Number(el.dataset.hole);
      ui.sheet = null;
      break;
    case 'map':
      ui.sheet = { type: 'map', hole: Number(el.dataset.hole) };
      break;
    case 'keypad':
      vibrate();
      ui.sheet = { type: 'keypad', pid: id, hole: ui.hole, role: el.dataset.role, ten: false };
      break;
    case 'admin-hole':
      ui.sheet = { type: 'keypad', pid: id, hole: Number(el.dataset.hole), role: 'both', ten: false, back: { type: 'card', pid: id } };
      break;
    case 'ten':
      ui.sheet = { ...ui.sheet, ten: !ui.sheet.ten };
      break;
    case 'key': {
      vibrate();
      const sh = ui.sheet;
      const raw = el.dataset.v;
      const value = raw === 'clear' ? null : raw === RAYA ? RAYA : Number(raw);
      const after = await saveScore(sh.pid, sh.hole, sh.role, value);
      ui.sheet = sh.back || null;
      // Auto-advance once both my entries for this hole are in.
      const me = prefs.me;
      if (sh.role !== 'both' && me && value !== null) {
        const victim = victimOf(me, groups());
        const selfDone = after[me]?.holes?.[sh.hole]?.self !== undefined;
        const vicDone = !victim || after[victim]?.holes?.[sh.hole]?.marker !== undefined;
        if (selfDone && vicDone && sh.hole < 18 && ui.hole === sh.hole) {
          ui.hole = sh.hole + 1;
          toast(`Hoyo ${sh.hole} apuntado ✓`);
        }
      }
      break;
    }
    case 'card':
      ui.sheet = { type: 'card', pid: id };
      break;
    case 'openhole': {
      const h = Number(el.dataset.hole);
      ui.openHole = ui.openHole === h ? null : h;
      break;
    }
    // admin
    case 'admin-login': {
      const pass = document.getElementById('admin-pass').value;
      if ((await sha256(pass)) === ADMIN_PASSWORD_SHA256) {
        ui.admin = true;
        sessionStorage.setItem('prietorneo-admin', '1');
      } else return toast('Contraseña incorrecta');
      break;
    }
    case 'reveal':
      store.saveMeta({ reveal: !S.meta?.reveal });
      break;
    case 'admin-exit':
      ui.tab = 'clasificacion';
      history.replaceState(null, '', location.pathname);
      break;
    case 'p-del': {
      const p = player(id);
      if (!confirm(`¿Eliminar a ${p.name} y sus resultados?`)) return;
      saveGroups((gs) => gs.forEach((g) => { g.order = g.order.filter((x) => x !== id); }));
      store.removePlayer(id);
      break;
    }
    case 'p-add': {
      const name = document.getElementById('new-name').value.trim();
      if (!name) return toast('Escribe un nombre');
      let pid = slug(name) || 'jugador';
      if (player(pid)) pid += '-' + Math.random().toString(36).slice(2, 5);
      store.updatePlayer(pid, { name, gender: document.getElementById('new-gender').value, hcp: null });
      break;
    }
    case 'g-add':
      saveGroups((gs) => gs.push({ id: 'g' + Date.now(), name: `Partida ${gs.length + 1}`, time: '10:30', order: [] }));
      break;
    case 'g-del':
      if (!confirm('¿Eliminar partida?')) return;
      saveGroups((gs) => gs.splice(Number(el.dataset.gi), 1));
      break;
    case 'm-up':
    case 'm-down': {
      const gi = Number(el.dataset.gi);
      const k = Number(el.dataset.k);
      const j = a === 'm-up' ? k - 1 : k + 1;
      saveGroups((gs) => {
        const o = gs[gi].order;
        [o[k], o[j]] = [o[j], o[k]];
      });
      break;
    }
    case 'm-del':
      saveGroups((gs) => gs[Number(el.dataset.gi)].order.splice(Number(el.dataset.k), 1));
      break;
    case 'reset-scores':
      if (!confirm('¿Borrar TODOS los resultados y momentos? No se puede deshacer.')) return;
      await store.resetScores();
      await store.saveMeta({ reveal: false });
      localStorage.removeItem('prietorneo-lastpos');
      localStorage.removeItem('prietorneo-arrows');
      toast('Resultados borrados');
      break;
    case 'reset-all':
      if (!confirm('¿Reiniciar TODO a los valores por defecto? Se pierden jugadores, partidas y resultados.')) return;
      await store.resetAll();
      toast('Reiniciado');
      break;
    default:
      return;
  }
  render(true);
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  const c = el.dataset.change;
  if (!c) return;
  const id = el.dataset.id;
  const gi = Number(el.dataset.gi);
  if (c === 'p-name' && el.value.trim()) store.updatePlayer(id, { name: el.value.trim() });
  else if (c === 'p-gender') store.updatePlayer(id, { gender: el.value });
  else if (c === 'p-hcp') store.updatePlayer(id, { hcp: el.value.trim() === '' ? null : parseHcp(el.value) });
  else if (c === 'g-name') saveGroups((gs) => { gs[gi].name = el.value; });
  else if (c === 'g-time') saveGroups((gs) => { gs[gi].time = el.value; });
  else if (c === 'm-add' && el.value) saveGroups((gs) => { gs[gi].order.push(el.value); });
  else if (c === 'dedication') store.saveMeta({ dedication: el.value });
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'hcp-input') updateHcpPreview();
});

document.addEventListener('focusout', () => {
  // Delay so a tap on a button after typing is handled before we repaint.
  setTimeout(() => {
    if (renderPending) render();
  }, 400);
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && ev.target.id === 'admin-pass') document.querySelector('[data-action="admin-login"]').click();
  if (ev.key === 'Enter' && ev.target.id === 'hcp-input') document.querySelector('[data-action="hcp-save"]').click();
});

function syncRoute() {
  if (location.hash === '#admin') {
    ui.tab = 'admin';
    prefs.seenCover = true;
  }
}
window.addEventListener('hashchange', () => {
  syncRoute();
  render();
});
syncRoute();

store.subscribe((state) => {
  clearTimeout(loadTimer);
  S = state;
  render();
});
