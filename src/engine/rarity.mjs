// Rarity tiers: rank answers by popularity (pageviews) into score tiers.
import { TIERS } from './tiers.mjs';

const POINTS = Object.fromEntries(TIERS.map((t) => [t.id, t.points]));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function oversteerIds(ranked, exclude) {
  const withLinks = ranked.filter((r) => isNum(r.sitelinks));
  if (withLinks.length < 10) return [];
  const xs = withLinks.map((r) => Math.log(r.sitelinks + 1));
  const ys = withLinks.map((r) => Math.log(r.popularity + 1));
  const m = withLinks.length;
  const mx = xs.reduce((a, b) => a + b, 0) / m;
  const my = ys.reduce((a, b) => a + b, 0) / m;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < m; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
  }
  if (!(sxx > 1e-12)) return [];
  const slope = sxy / sxx;
  const icpt = my - slope * mx;
  const resid = new Map();
  withLinks.forEach((r, i) => resid.set(r, ys[i] - (icpt + slope * xs[i])));
  const topN = Math.ceil(0.4 * ranked.length);
  return ranked
    .slice(0, topN)
    .filter((r) => r !== exclude && resid.has(r) && resid.get(r) > Math.log(4))
    .sort((a, b) => resid.get(b) - resid.get(a))
    .slice(0, 2);
}

// Share of answers that must have a positive popularity for a set to be tiered.
export const MIN_RANKED_SHARE = 0.8;

// Stable, non-alphabetical tie-break: FNV-1a hash of the answer text.
function tieKey(answer) {
  let h = 0x811c9dc5;
  const s = String(answer);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * Rank answers by popularity into tiers. Answers with neither a wiki page nor a popularity
 * (e.g. textFallback rows) cannot be looked up: they are left out of the coverage count
 * and stay purple. Throws a RangeError (so the candidate fails and another recipe is used)
 * when fewer than 80% of the remaining answers have a positive popularity.
 * The gem is drawn from the lowest positive popularity group (answers at 0 or below are
 * never the gem). Within that group the lowest tieKey wins, so a tie is broken stably and
 * not alphabetically. Answers with a wiki page are preferred: if none in the lowest group
 * has one, the lowest group among answers that do is used, else any answer.
 * Answers marked `sharedPage` (their wiki page is another answer's) count like answers
 * with no wiki page. `skipGem` (a Set of input objects) are never the gem: the caller
 * uses it to try the next-lowest answer when the gem has no usable fact.
 */
export function assignTiers(raw, { skipGem } = {}) {
  if (!raw.length) return [];
  const tierOf = new Map(); // input object -> tier id
  const ranked = raw
    .filter((r) => isNum(r.popularity))
    .sort((a, b) => b.popularity - a.popularity || tieKey(a.answer) - tieKey(b.answer)
      || String(a.answer).localeCompare(String(b.answer), 'en'));
  const n = ranked.length;
  const eligible = raw.filter((r) => (r.wiki && !r.sharedPage) || isNum(r.popularity)).length;
  const positive = ranked.filter((r) => r.popularity > 0).length;
  if (!positive || positive < MIN_RANKED_SHARE * eligible - 1e-9) {
    throw new RangeError(`could rank only ${positive} of ${eligible} answers by popularity`);
  }

  const nY = Math.ceil(0.2 * n);
  const nG = Math.round(0.3 * n);
  const nL = Math.round(0.25 * n);
  ranked.forEach((r, i) => {
    tierOf.set(r, i < nY ? 'yellow' : i < nY + nG ? 'green' : i < nY + nG + nL ? 'latebraker' : 'purple');
  });

  const pickGem = (pool) => {
    if (!pool.length) return null;
    const low = Math.min(...pool.map((r) => r.popularity));
    return pool.filter((r) => r.popularity === low)
      .reduce((best, r) => (tieKey(r.answer) < tieKey(best.answer) ? r : best));
  };
  const pos = ranked.filter((r) => r.popularity > 0 && !skipGem?.has(r));
  const eleven = pickGem(pos.filter((r) => r.wiki)) ?? pickGem(pos);
  for (const r of oversteerIds(ranked, eleven)) tierOf.set(r, 'oversteer');
  if (eleven) tierOf.set(eleven, 'eleven');

  return raw.map((r) => {
    const tier = tierOf.get(r) ?? 'purple';
    return { ...r, tier, points: POINTS[tier] };
  });
}
