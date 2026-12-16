// Local persistence: settings, lap history and stats, friends' results and the
// per-session cache of resolved rounds. Everything sits behind injectable
// Storage-like objects so it can be tested in Node with a fake localStorage.
import { decodeResult, decodeChallenge, encodeResult } from '../engine/codes.mjs';
import { TIERS } from '../engine/tiers.mjs';
import { TRACKS, GROUPS } from '../engine/tracks.mjs';
import { lapTime } from '../engine/challenge.mjs';

const KEYS = { settings: 'et:settings', history: 'et:history', friends: 'et:friends', started: 'et:started', own: 'et:own', tab: 'et:tab' };
const MAX_STARTED = 60;
const MAX_OWN = 300;
/** A started solo daily whose playing tab has not checked in for this long is settled. */
export const STALE_MS = 90000;
/** How often the playing tab refreshes its started marker. */
export const HEARTBEAT_MS = 5000;
const ROUNDS_PREFIX = 'et:rounds:';
const MAX_HISTORY = 2000;
const MAX_FRIENDS = 300;
const DAY = 86400000;

export const DEFAULT_SETTINGS = Object.freeze({ mute: false, reducedMotion: false, name: '', showAnswersInShare: false });

/** In-memory Storage stand-in (private mode, tests, or no storage at all). */
export function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
    clear: () => m.clear(),
  };
}

function probe(name) {
  try {
    const s = globalThis[name];
    if (!s) return null;
    const k = '__et_probe__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

const utcDate = (d) => new Date(d).toISOString().slice(0, 10);
const dailyDate = (code) => (/^d\.(\d{4}-\d{2}-\d{2})$/.exec(String(code)) || [])[1] ?? null;
const isInt = (v) => Number.isInteger(v);

function b64url(str) {
  let bin = '';
  for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  try {
    let b = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** Validate and normalise a history entry; returns null when it is not usable. */
export function cleanEntry(e) {
  if (!e || typeof e !== 'object') return null;
  const ch = decodeChallenge(e.challenge);
  if (!ch || typeof e.challenge !== 'string') return null;
  if (typeof e.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return null;
  if (!TRACKS.some((t) => t.id === e.track)) return null;
  if (!(Number.isFinite(e.lapMs) && e.lapMs > 0)) return null;
  if (!Array.isArray(e.tiers) || e.tiers.length < 1 || e.tiers.length > 10) return null;
  if (!e.tiers.every((t) => isInt(t) && t >= 0 && t < TIERS.length)) return null;
  const out = { challenge: e.challenge, date: e.date, track: e.track, lapMs: Math.round(e.lapMs), tiers: [...e.tiers] };
  if (Array.isArray(e.groups) && e.groups.length === e.tiers.length && e.groups.every((g) => GROUPS.includes(g))) {
    out.groups = [...e.groups];
  }
  if (e.abandoned === true) out.abandoned = true;
  return out;
}

/** A decoded result is only usable when its sector count matches its challenge. */
export function resultFits(r) {
  const ch = r && decodeChallenge(r.challenge);
  return !!ch && Array.isArray(r.tiers) && r.tiers.length === ch.rounds;
}

const entryKey = (e) => `${e.challenge}|${e.date}|${e.lapMs}|${e.tiers.join('')}`;

/** Short random id (base36). Used for tab ids and result ownership tags. */
export function randomId(len = 8) {
  const bytes = new Uint8Array(len);
  try { globalThis.crypto.getRandomValues(bytes); } catch { for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256); }
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}

export function createStorage({
  local = probe('localStorage') ?? memoryStorage(),
  session = probe('sessionStorage') ?? memoryStorage(),
  now = () => Date.now(),
} = {}) {
  const read = (store, key, fallback) => {
    try {
      const raw = store.getItem(key);
      if (raw === null) return fallback;
      const v = JSON.parse(raw);
      return v ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (store, key, value) => {
    try { store.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  };

  // ---------- settings ----------
  function loadSettings() {
    const s = read(local, KEYS.settings, {});
    const out = { ...DEFAULT_SETTINGS };
    if (s && typeof s === 'object') {
      for (const k of ['mute', 'reducedMotion', 'showAnswersInShare']) if (typeof s[k] === 'boolean') out[k] = s[k];
      if (typeof s.name === 'string') out.name = [...s.name.trim()].slice(0, 12).join('');
    }
    return out;
  }
  function saveSettings(patch) {
    const next = { ...loadSettings(), ...(patch || {}) };
    next.name = [...String(next.name ?? '').trim()].slice(0, 12).join('');
    write(local, KEYS.settings, next);
    return loadSettings();
  }

  // ---------- history ----------
  const list = () => {
    const raw = read(local, KEYS.history, []);
    return Array.isArray(raw) ? raw.map(cleanEntry).filter(Boolean) : [];
  };
  const store = (entries) => write(local, KEYS.history, entries.slice(-MAX_HISTORY));

  const history = {
    list,
    /** True when this challenge code already has a recorded lap. */
    played(challenge) {
      return list().some((e) => e.challenge === challenge);
    },
    /**
     * Record a lap. A daily counts once (its first lap); later laps of the same
     * daily are practice and are not recorded. Custom challenges always record.
     * Returns { recorded, practice }.
     */
    add(entry) {
      const e = cleanEntry(entry);
      if (!e) return { recorded: false, practice: false };
      const all = list();
      if (dailyDate(e.challenge) && all.some((x) => x.challenge === e.challenge)) return { recorded: false, practice: true };
      all.push(e);
      return { recorded: store(all), practice: false };
    },
    /**
     * Derived stats. `today` (Date, ms or YYYY-MM-DD) defaults to now.
     *   streak: consecutive daily challenge dates recorded, ending today
     *           (or yesterday, while today's daily is still to play)
     *   best: { [trackId]: entry with the fastest lap }
     *   tierCounts: sectors per tier index
     *   byGroup: { [group]: { sectors, points, avg } } (entries that know their groups)
     */
    stats({ today = Date.now() } = {}) {
      const entries = list();
      // A daily counts toward the streak only when played on its own UTC date, or the
      // next day (a lap started before midnight). Old dailies never back-fill it.
      const nextDay = (d) => utcDate(Date.parse(`${d}T00:00:00Z`) + DAY);
      const days = new Set(entries
        .filter((e) => { const d = dailyDate(e.challenge); return d && (e.date === d || e.date === nextDay(d)); })
        .map((e) => dailyDate(e.challenge)));
      const t0 = typeof today === 'string' ? Date.parse(`${today}T00:00:00Z`) : new Date(today).getTime();
      let cursor = Date.parse(`${utcDate(t0)}T00:00:00Z`);
      if (!days.has(utcDate(cursor))) cursor -= DAY;
      let streak = 0;
      while (days.has(utcDate(cursor))) { streak += 1; cursor -= DAY; }

      const best = {};
      const tierCounts = TIERS.map(() => 0);
      const byGroup = {};
      for (const e of entries) {
        if (!best[e.track] || e.lapMs < best[e.track].lapMs) best[e.track] = e;
        e.tiers.forEach((t, i) => {
          tierCounts[t] += 1;
          const g = e.groups?.[i];
          if (!g) return;
          const b = (byGroup[g] ??= { sectors: 0, points: 0, avg: 0 });
          b.sectors += 1;
          b.points += TIERS[t].points;
        });
      }
      for (const b of Object.values(byGroup)) b.avg = Math.round(b.points / b.sectors);
      return { streak, best, tierCounts, byGroup, laps: entries.length };
    },
    clear() { store([]); },
  };

  // ---------- my own result links ----------
  // A result code alone cannot tell two drivers apart when they share a name and
  // tiers, so each lap's share link carries a random tag (`#r=<code>&k=<tag>`). The
  // tag is per lap, not per device, so links from different days cannot be tied together.
  const ownPairs = () => {
    const raw = read(local, KEYS.own, []);
    return Array.isArray(raw) ? raw.filter((p) => Array.isArray(p) && typeof p[0] === 'string' && typeof p[1] === 'string') : [];
  };
  const baseCode = (r) => encodeResult({ challenge: r.challenge, name: r.name, tiers: r.tiers });
  const own = {
    /** A fresh tag for a lap's share link. */
    newTag: () => randomId(8),
    /** Remember that this tag and result (answers ignored) are mine. */
    remember(tag, r) {
      if (!tag || !r) return false;
      const code = baseCode(r);
      const pairs = ownPairs();
      if (pairs.some(([t, c]) => t === tag && c === code)) return true;
      pairs.push([tag, code]);
      return write(local, KEYS.own, pairs.slice(-MAX_OWN));
    },
    /**
     * True when `r` (a decoded result) is one of my laps. With a tag, only the tag
     * counts; a bare code (no tag) falls back to matching a code I shared.
     */
    is(r, tag) {
      if (!r) return false;
      const pairs = ownPairs();
      if (tag) return pairs.some(([t]) => t === tag);
      const code = baseCode(r);
      return pairs.some(([, c]) => c === code);
    },
  };

  // ---------- daily "started" markers (close the casual replay paths) ----------
  // Each marker names the tab playing it (a per-tab id kept in sessionStorage, so a
  // reload keeps it) and a heartbeat time. settle() only touches markers of this tab,
  // or ones whose tab stopped beating, so a lap in progress elsewhere is left alone.
  let tabId = read(session, KEYS.tab, null);
  if (typeof tabId !== 'string' || !tabId) {
    tabId = randomId(10);
    write(session, KEYS.tab, tabId);
  }
  const markers = () => {
    const raw = read(local, KEYS.started, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  };
  const saveMarkers = (m) => {
    const keys = Object.keys(m);
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_STARTED))) delete m[k];
    return write(local, KEYS.started, m);
  };
  const daily = {
    tabId,
    /** Mark a daily as started (solo "Lights out" tap, or a race-night lap under way). First start wins. */
    start(code, { track, date, groups, rounds, via = 'solo' } = {}) {
      if (!dailyDate(code)) return false;
      const m = markers();
      if (m[code]) return true;
      const n = Array.isArray(groups) ? groups.length : rounds ?? decodeChallenge(code)?.rounds ?? 7;
      m[code] = {
        via: via === 'night' ? 'night' : 'solo', track, date, groups: Array.isArray(groups) ? groups : null, rounds: n, tiers: [],
        owner: tabId, beat: now(),
      };
      return saveMarkers(m);
    },
    /** The playing tab checks in, so other tabs know the lap is still live. */
    beat(code) {
      const m = markers();
      if (!m[code] || m[code].owner !== tabId) return false;
      m[code].beat = now();
      return saveMarkers(m);
    },
    /** True when a solo daily is under way in another tab that is still beating. */
    liveElsewhere(code) {
      const mk = markers()[code];
      return !!mk && mk.via !== 'night' && mk.owner !== tabId && Number.isFinite(mk.beat) && now() - mk.beat <= STALE_MS;
    },
    /** Tiers played so far in a started solo daily. */
    progress(code, tiers) {
      const m = markers();
      if (!m[code]) return false;
      m[code].tiers = [...tiers];
      if (m[code].owner === tabId) m[code].beat = now();
      return saveMarkers(m);
    },
    get(code) { return markers()[code] ?? null; },
    finish(code) {
      const m = markers();
      if (!m[code] || m[code].via === 'night') return;
      delete m[code];
      saveMarkers(m);
    },
    /** A daily is used once it was recorded or started (solo or race night). */
    used(code) { return history.played(code) || !!markers()[code]; },
    /**
     * Turn started-but-unfinished solo dailies into recorded laps, with Barriers for
     * the unplayed sectors (flagged `abandoned`). Only markers this tab left behind,
     * or whose tab has gone quiet for STALE_MS, are settled. Returns how many were settled.
     */
    settle() {
      const m = markers();
      let n = 0;
      let changed = false;
      for (const [code, mk] of Object.entries(m)) {
        if (mk.via === 'night') continue;
        const mine = mk.owner === tabId;
        const stale = !Number.isFinite(mk.beat) || now() - mk.beat > STALE_MS;
        if (!mine && !stale) continue;
        if (!history.played(code)) {
          const tiers = Array.from({ length: mk.rounds }, (_, i) => mk.tiers?.[i] ?? 0);
          const track = TRACKS.find((t) => t.id === mk.track) ?? TRACKS[0];
          const score = tiers.reduce((a, t) => a + (TIERS[t]?.points ?? 0), 0);
          const r = history.add({
            challenge: code, date: mk.date, track: track.id, tiers, abandoned: true,
            lapMs: lapTime(score, tiers.length, track),
            ...(mk.groups ? { groups: mk.groups } : {}),
          });
          if (!r.recorded) continue;
          n += 1;
        }
        delete m[code];
        changed = true;
      }
      if (changed) saveMarkers(m);
      return n;
    },
  };

  // ---------- export / import ----------
  function exportCode() {
    const rows = list().map((e) => [e.challenge, e.date, e.track, e.lapMs, e.tiers.join(''), (e.groups || []).map((g) => GROUPS.indexOf(g)).join('')]);
    return `h1.${b64url(JSON.stringify(rows))}`;
  }
  /** Merge an exported history. Returns the number of new laps, or null if the code is unreadable. */
  function importCode(str) {
    const s = String(str ?? '').trim().replace(/[\s.,;!?)\]'"]+$/, '');
    const m = /^h1\.([A-Za-z0-9_-]+)$/.exec(s);
    if (!m) return null;
    const json = unb64url(m[1]);
    if (json === null) return null;
    let rows;
    try { rows = JSON.parse(json); } catch { return null; }
    if (!Array.isArray(rows)) return null;
    const incoming = [];
    for (const r of rows) {
      if (!Array.isArray(r)) return null;
      const [challenge, date, track, lapMs, tiers, groups] = r;
      const e = cleanEntry({
        challenge, date, track, lapMs,
        tiers: String(tiers ?? '').split('').filter(Boolean).map(Number),
        groups: String(groups ?? '').split('').filter(Boolean).map((i) => GROUPS[+i]),
      });
      if (!e) return null;
      incoming.push(e);
    }
    const all = list();
    const keys = new Set(all.map(entryKey));
    let added = 0;
    for (const e of incoming) {
      if (keys.has(entryKey(e))) continue;
      if (dailyDate(e.challenge) && all.some((x) => x.challenge === e.challenge)) continue; // daily counts once
      all.push(e);
      keys.add(entryKey(e));
      added += 1;
    }
    all.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    store(all);
    return added;
  }

  // ---------- friends' results ----------
  const friendCodes = () => {
    const raw = read(local, KEYS.friends, []);
    return Array.isArray(raw) ? raw.filter((c) => typeof c === 'string') : [];
  };
  const decodeAll = () => friendCodes().map((code) => {
    const r = decodeResult(code);
    return r ? { ...r, code } : null;
  }).filter(Boolean);

  const friends = {
    /** Save a friend's result code (link or bare code). Returns the decoded result, or null. */
    add(resultCode) {
      const r = decodeResult(resultCode);
      if (!r || !resultFits(r)) return null;
      const code = encodeResult(r);
      const codes = friendCodes().filter((c) => c !== code);
      codes.push(code);
      write(local, KEYS.friends, codes.slice(-MAX_FRIENDS));
      return { ...r, code };
    },
    /** Friends' results for one challenge code (all of them without an argument). */
    list(challenge) {
      const all = decodeAll();
      return challenge === undefined ? all : all.filter((r) => r.challenge === challenge);
    },
    clear() { write(local, KEYS.friends, []); },
  };

  // ---------- resolved rounds for this browser session ----------
  const sessionCache = {
    get(challengeCode) {
      const v = read(session, ROUNDS_PREFIX + challengeCode, null);
      return Array.isArray(v) && v.length ? v : null;
    },
    set(challengeCode, rounds) {
      return write(session, ROUNDS_PREFIX + challengeCode, rounds);
    },
  };

  return { loadSettings, saveSettings, history, daily, own, friends, sessionCache, exportCode, importCode };
}

let shared = null;
/** The app-wide storage bound to the browser's localStorage/sessionStorage. */
export function storage() {
  shared ??= createStorage();
  return shared;
}
