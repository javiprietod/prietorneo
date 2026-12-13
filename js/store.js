// Data layer. Same API over Firestore (realtime) or localStorage (local test mode).
//
// Firestore layout:
//   meta/tournament   { groups: [{id,name,time,order:[playerId]}], dedication }
//   players/{id}      { name, gender: 'M'|'F', hcp: number|null }
//   scores/{playerId} { holes: { "1": { self, marker }, ... } }
//   feed/{auto}       { ts, text, kind, playerId }
import { FIREBASE_CONFIG, DEFAULT_PLAYERS, DEFAULT_GROUPS, TOURNAMENT } from './config.js';

const SDK = 'https://www.gstatic.com/firebasejs/11.0.2';

const emptyState = () => ({ ready: false, meta: null, players: [], scores: {}, feed: [] });

function seedState() {
  return {
    meta: { groups: DEFAULT_GROUPS, dedication: TOURNAMENT.dedication },
    players: DEFAULT_PLAYERS,
    scores: {},
    feed: [],
  };
}

// ── Local mode ───────────────────────────────────────────────────────────
function createLocalStore() {
  const KEY = 'prietorneo-local-db';
  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || seedState();
    } catch {
      return seedState();
    }
  };
  let db = load();
  const listeners = new Set();
  const emit = () => {
    const s = { ...structuredClone(db), ready: true };
    listeners.forEach((l) => l(s));
  };
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(db));
    emit();
  };
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      db = load();
      emit();
    }
  });
  return {
    mode: 'local',
    subscribe(fn) {
      listeners.add(fn);
      fn({ ...structuredClone(db), ready: true });
      return () => listeners.delete(fn);
    },
    async setScore(playerId, hole, role, value) {
      const s = (db.scores[playerId] ||= { holes: {} });
      const h = (s.holes[hole] ||= {});
      if (value === null) delete h[role];
      else h[role] = value;
      save();
    },
    async setHoleBoth(playerId, hole, value) {
      const s = (db.scores[playerId] ||= { holes: {} });
      if (value === null) delete s.holes[hole];
      else s.holes[hole] = { self: value, marker: value };
      save();
    },
    async updatePlayer(id, data) {
      const p = db.players.find((x) => x.id === id);
      if (p) Object.assign(p, data);
      else db.players.push({ id, hcp: null, ...data });
      save();
    },
    async removePlayer(id) {
      db.players = db.players.filter((p) => p.id !== id);
      delete db.scores[id];
      save();
    },
    async saveMeta(meta) {
      db.meta = { ...db.meta, ...meta };
      save();
    },
    async addFeed(item) {
      db.feed.unshift({ id: String(Date.now() + Math.random()), ts: Date.now(), ...item });
      db.feed = db.feed.slice(0, 60);
      save();
    },
    async resetScores() {
      db.scores = {};
      db.feed = [];
      save();
    },
    async resetAll() {
      db = seedState();
      save();
    },
  };
}

// ── Firestore mode ───────────────────────────────────────────────────────
async function createFirestoreStore() {
  const { initializeApp } = await import(`${SDK}/firebase-app.js`);
  const fs = await import(`${SDK}/firebase-firestore.js`);
  const {
    initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
    doc, collection, onSnapshot, setDoc, deleteDoc, addDoc, getDocs, writeBatch,
    query, orderBy, limit, deleteField, getDoc,
  } = fs;

  const app = initializeApp(FIREBASE_CONFIG);
  // Offline cache: writes made with no signal are queued and sync later.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });

  const state = emptyState();
  const onErr = (e) => {
    console.error('Firestore', e);
    window.dispatchEvent(new CustomEvent('prietorneo-error', { detail: e.message }));
  };
  const got = { meta: false, players: false, scores: false };
  const listeners = new Set();
  const emit = () => {
    state.ready = got.meta && got.players && got.scores;
    if (!state.ready) return;
    const s = structuredClone(state);
    listeners.forEach((l) => l(s));
  };

  // Seed on very first run. Not awaited: with no signal on the course the app must still open from cache.
  const metaRef = doc(db, 'meta', 'tournament');
  getDoc(metaRef)
    .then((snap) => (snap.exists() ? null : seed()))
    .catch((e) => console.warn('Seed check skipped', e));

  async function seed() {
    const s = seedState();
    const b = writeBatch(db);
    b.set(metaRef, s.meta);
    s.players.forEach(({ id, ...p }) => b.set(doc(db, 'players', id), p));
    await b.commit();
  }

  onSnapshot(metaRef, (snap) => {
    state.meta = snap.exists() ? snap.data() : { groups: [], dedication: TOURNAMENT.dedication };
    got.meta = true;
    emit();
  }, onErr);
  onSnapshot(collection(db, 'players'), (snap) => {
    state.players = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    got.players = true;
    emit();
  }, onErr);
  onSnapshot(collection(db, 'scores'), (snap) => {
    state.scores = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    got.scores = true;
    emit();
  }, onErr);
  onSnapshot(query(collection(db, 'feed'), orderBy('ts', 'desc'), limit(60)), (snap) => {
    state.feed = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    emit();
  }, onErr);

  return {
    mode: 'firebase',
    subscribe(fn) {
      listeners.add(fn);
      if (state.ready) fn(structuredClone(state));
      return () => listeners.delete(fn);
    },
    setScore(playerId, hole, role, value) {
      return setDoc(
        doc(db, 'scores', playerId),
        { holes: { [hole]: { [role]: value === null ? deleteField() : value } } },
        { merge: true },
      );
    },
    setHoleBoth(playerId, hole, value) {
      return setDoc(
        doc(db, 'scores', playerId),
        { holes: { [hole]: value === null ? deleteField() : { self: value, marker: value } } },
        { merge: true },
      );
    },
    updatePlayer(id, data) {
      return setDoc(doc(db, 'players', id), data, { merge: true });
    },
    async removePlayer(id) {
      await deleteDoc(doc(db, 'players', id));
      await deleteDoc(doc(db, 'scores', id));
    },
    saveMeta(meta) {
      return setDoc(metaRef, meta, { merge: true });
    },
    addFeed(item) {
      return addDoc(collection(db, 'feed'), { ts: Date.now(), ...item });
    },
    async resetScores() {
      const b = writeBatch(db);
      (await getDocs(collection(db, 'scores'))).forEach((d) => b.delete(d.ref));
      (await getDocs(collection(db, 'feed'))).forEach((d) => b.delete(d.ref));
      await b.commit();
    },
    async resetAll() {
      const b = writeBatch(db);
      for (const c of ['scores', 'feed', 'players']) {
        (await getDocs(collection(db, c))).forEach((d) => b.delete(d.ref));
      }
      await b.commit();
      await seed();
    },
  };
}

export async function createStore() {
  if (FIREBASE_CONFIG.apiKey) {
    try {
      return await createFirestoreStore();
    } catch (e) {
      console.error('Firebase falló, usando modo local', e);
    }
  }
  return createLocalStore();
}
