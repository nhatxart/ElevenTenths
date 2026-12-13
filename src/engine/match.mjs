// Answer matching: normalisation, auto aliases and fuzzy judging. Pure, no DOM.

const MAX_INPUT = 256;

export function normalize(s) {
  return String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

const stripParen = (s) => String(s ?? '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();

// Words that are never useful as a one-word alias (normalized form).
const GENERIC = new Set([
  'prix', 'grand', 'circuit', 'circuito', 'circuits', 'park', 'stadium', 'raceway', 'ring', 'speedway',
  'autodrome', 'autodromo', 'international', 'internacional', 'internazionale', 'nazionale', 'motorsport',
  'motorsports', 'racing', 'race', 'races', 'rally', 'rallye', 'series', 'championship', 'cup', 'trophy',
  'team', 'games', 'game', 'edition', 'hours', 'street', 'track', 'motor', 'club', 'world', 'f1', 'gp',
  'course', 'formula', 'league', 'national', 'de', 'of', 'the', 'and',
  'package', 'engineering', 'climb', 'simulator', 'point', 'engine', 'engines',
]);

const SUFFIXES = [
  'Motor Racing Circuit', 'International Racing Circuit', 'International Circuit', 'Racing Circuit',
  'Street Circuit', 'Grand Prix Circuit', 'Circuit', 'International Raceway', 'Motor Speedway',
  'International Speedway', 'Raceway', 'Speedway', 'Motorsport Park', 'Autodrome', 'International',
];
const PREFIXES = [
  'Circuit de ', 'Circuit of the ', 'Circuit ', 'Autódromo Internacional ', 'Autodromo Internazionale ',
  'Autodromo Nazionale ', 'Autódromo ', 'Autodromo ',
];
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SUFFIX_RE = SUFFIXES.map((x) => new RegExp(`\\s+${esc(x).replace(/ /g, '\\s+')}$`, 'i'));
const PREFIX_RE = PREFIXES.map((x) => new RegExp(`^${esc(x).replace(/ /g, '\\s+')}`, 'i'));

// A phrase is generic when every word is a stop word (or empty / all digits).
const isGenericPhrase = (p) => String(p).split(/\s+/).filter(Boolean).every((w) => {
  const n = normalize(w);
  return !n || GENERIC.has(n) || /^\d+$/.test(n);
});
const EDITION_RE = /^(a-spec|prologue|remastered|deluxe|gold|edition|ultimate|complete|special)/i;
const ENDS_NUMBERED = /(?:\d|\b(?:[IVXLC]{2,}|[IVX]))$/;

// opts.surname=false disables only the last-token alias (generic words such as "France" or "Engine").
export function autoAliases(answer, wiki, { surname = true } = {}) {
  const out = [];
  const base = stripParen(answer);
  const tokens = base.split(/\s+/).filter(Boolean);
  if (surname && tokens.length > 1) {
    const last = tokens[tokens.length - 1];
    if (last.length >= 4 && !isGenericPhrase(last)) out.push(last);
  }
  const okAlias = (r) => normalize(r).length >= 4 && !isGenericPhrase(r);
  const addStripped = (from) => {
    for (const re of PREFIX_RE) {
      if (re.test(from)) { const r = from.replace(re, '').trim(); if (okAlias(r)) out.push(r); break; }
    }
    for (const re of SUFFIX_RE) {
      if (re.test(from)) { const r = from.replace(re, '').trim(); if (okAlias(r)) out.push(r); break; }
    }
  };
  addStripped(base);
  const sub = /^(.+?)(?::\s+|\s+[\u2013\u2014-]\s+)(.+)$/.exec(base);
  if (sub) {
    const before = sub[1].trim();
    const rest = sub[2].trim();
    out.push(`${before} ${rest}`);
    const edition = EDITION_RE.test(rest);
    // The subtitle alone ("Most Wanted") is a useful alias unless it is just an edition tag.
    if (!edition && okAlias(rest)) out.push(rest);
    // A bare series name ("Need for Speed") would match many games; only allow it for
    // edition-like subtitles or numbered titles ("Gran Turismo 3").
    if ((edition || ENDS_NUMBERED.test(before)) && okAlias(before)) out.push(before);
  }
  if (wiki) {
    const w = stripParen(String(wiki).replace(/_/g, ' '));
    if (w) { out.push(w); addStripped(w); }
  }
  if (base && base !== answer) out.push(base);
  return [...new Set(out)];
}

function levenshtein(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v;
      if (v < min) min = v;
    }
    if (min > limit) return limit + 1;
    prev = cur;
  }
  return prev[b.length];
}

const allowance = (len) => (len < 4 ? 0 : len < 8 ? 1 : 2);
const pop = (a) => a.popularity ?? 0;
const miss = (input) => ({ ok: false, input, tier: 'barriers', points: 0, corrected: false });

export function judge(round, input) {
  const raw = typeof input === 'string' ? input : String(input ?? '');
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_INPUT) return miss(raw);
  const n = normalize(trimmed);
  if (!n) return miss(raw);
  const answers = (round && round.answers) || [];

  const candidates = answers.map((a) => ({
    a,
    keys: [...new Set([a.answer, ...(a.aliases || [])].map(normalize).filter(Boolean))],
  }));
  const hit = (a, corrected) => ({ ok: true, input: raw, answer: a, tier: a.tier, points: a.points, corrected });

  let best = null;
  for (const { a, keys } of candidates) {
    if (keys.includes(n) && (!best || pop(a) > pop(best))) best = a;
  }
  if (best) return hit(best, false);
  // A bare stop word ("engine", "circuit", "racing") is never fuzzy-credited: it is one edit
  // away from short answers such as "H engine" or "V engine". Exact matches above still count.
  if (trimmed.split(/\s+/).every((w) => GENERIC.has(normalize(w)))) return miss(raw);

  let bestDist = Infinity;
  for (const { a, keys } of candidates) {
    let d = Infinity;
    for (const k of keys) {
      const lim = allowance(Math.min(n.length, k.length));
      const dist = levenshtein(n, k, lim);
      if (dist <= lim && dist < d) d = dist;
    }
    if (d < bestDist || (d === bestDist && best && pop(a) > pop(best))) {
      if (d !== Infinity) { bestDist = d; best = a; }
    }
  }
  return best ? hit(best, true) : miss(raw);
}

