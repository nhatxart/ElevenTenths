// Share codes for challenges and results. Pure; safe in Node and browsers.
import { hash32 } from './rng.mjs';
import { GROUPS } from './tracks.mjs';

const TIMERS = [0, 15, 25, 40];
const NAME_MAX = 12;
const MAX_SEED = 0xffffffff;

function strip(str) {
  if (typeof str !== 'string') return null;
  let s = str.trim();
  const idx = Math.max(s.lastIndexOf('#c='), s.lastIndexOf('#r='), s.lastIndexOf('#d='));
  if (idx >= 0) s = s.slice(idx + 3);
  // Share links may carry extra `&key=value` params after the code (e.g. the
  // web app's `&k=<tag>` ownership tag). Codes never contain '&'.
  const amp = s.indexOf('&');
  if (amp >= 0) s = s.slice(0, amp);
  return s.trim();
}

function validDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return false;
  const [y, mo, da] = [+m[1], +m[2], +m[3]];
  const t = new Date(Date.UTC(y, mo - 1, da));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === da;
}

function toB64url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) return null;
  try {
    let b = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    const bin = atob(b);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

const capName = (n) => [...String(n)].slice(0, NAME_MAX).join('');

export function encodeChallenge(s) {
  if (!s || typeof s !== 'object') throw new TypeError('settings required');
  if (s.kind === 'daily') {
    if (!validDate(s.date)) throw new RangeError('bad date');
    return `d.${s.date}`;
  }
  let mask = 0;
  for (const g of s.groups) {
    const i = GROUPS.indexOf(g);
    if (i < 0) throw new RangeError(`unknown group ${g}`);
    mask |= 1 << i;
  }
  return ['c1', (s.seed >>> 0).toString(36), mask.toString(36), s.mix.join(''), s.rounds, s.timer].join('.');
}

export function decodeChallenge(str) {
  try {
    const s = strip(str);
    if (!s) return null;
    let m = /^d\.(\d{4}-\d{2}-\d{2})$/.exec(s);
    if (m) {
      if (!validDate(m[1])) return null;
      return { v: 1, kind: 'daily', date: m[1], seed: hash32(m[1]), groups: [...GROUPS], mix: [2, 3, 2], rounds: 7, timer: 25 };
    }
    m = /^c1\.([0-9a-z]{1,7})\.([0-9a-z]{1,2})\.(\d{3})\.(\d{1,2})\.(\d{1,2})$/.exec(s);
    if (!m) return null;
    const seed = parseInt(m[1], 36);
    const mask = parseInt(m[2], 36);
    const mix = m[3].split('').map(Number);
    const rounds = +m[4];
    const timer = +m[5];
    if (!(seed >= 0 && seed <= MAX_SEED)) return null;
    if (!(mask > 0 && mask < 1 << GROUPS.length)) return null;
    if (rounds < 3 || rounds > 10) return null;
    if (mix[0] + mix[1] + mix[2] !== rounds) return null;
    if (!TIMERS.includes(timer)) return null;
    return { v: 1, kind: 'custom', seed, groups: GROUPS.filter((_, i) => mask & (1 << i)), mix, rounds, timer };
  } catch {
    return null;
  }
}

export function encodeResult(r) {
  const parts = [r.challenge, toB64url(capName(r.name)), r.tiers.join('')];
  if (r.answers) parts.push(toB64url(JSON.stringify(r.answers)));
  return parts.join('~');
}

export function decodeResult(str) {
  try {
    const s = strip(str);
    if (!s) return null;
    const parts = s.split('~');
    if (parts.length < 3 || parts.length > 4) return null;
    const ch = decodeChallenge(parts[0]);
    if (!ch || parts[0] !== encodeChallenge(ch)) return null;
    const name = fromB64url(parts[1]);
    if (name === null) return null;
    const capped = capName(name);
    if (!capped.trim()) return null;
    if (!/^[0-6]{3,10}$/.test(parts[2])) return null;
    const tiers = parts[2].split('').map(Number);
    const out = { challenge: parts[0], name: capped, tiers };
    if (parts.length === 4) {
      const json = fromB64url(parts[3]);
      if (json === null) return null;
      const answers = JSON.parse(json);
      if (!Array.isArray(answers) || answers.length !== tiers.length || !answers.every((a) => typeof a === 'string')) return null;
      out.answers = answers;
    }
    return out;
  } catch {
    return null;
  }
}
