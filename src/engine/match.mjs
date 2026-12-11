// Answer matching: normalisation, auto aliases and fuzzy judging. Pure, no DOM.

const MAX_INPUT = 256;

export function normalize(s) {
  return String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

const stripParen = (s) => String(s ?? '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();

export function autoAliases(answer, wiki) {
  const out = [];
  const base = stripParen(answer);
  const tokens = base.split(/\s+/).filter(Boolean);
  if (tokens.length > 1) {
    const last = tokens[tokens.length - 1];
    if (last.length >= 4) out.push(last);
  }
  if (wiki) {
    const w = stripParen(String(wiki).replace(/_/g, ' '));
    if (w) out.push(w);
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

