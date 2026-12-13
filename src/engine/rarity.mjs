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
 * Rank answers by popularity into tiers. Throws a RangeError (so the candidate fails and
 * another recipe is used) when fewer than 80% of answers have a positive popularity, or
 * when no answer can be the gem: the gem is the least popular answer whose popularity is
 * positive and not shared with another answer (preferring answers with a wiki page).
 */
export function assignTiers(raw) {
  if (!raw.length) return [];
  const tierOf = new Map(); // input object -> tier id
  const ranked = raw
    .filter((r) => isNum(r.popularity))
    .sort((a, b) => b.popularity - a.popularity || tieKey(a.answer) - tieKey(b.answer)
      || String(a.answer).localeCompare(String(b.answer), 'en'));
  const n = ranked.length;
  const positive = ranked.filter((r) => r.popularity > 0).length;
  if (positive < MIN_RANKED_SHARE * raw.length - 1e-9) {
    throw new RangeError(`could rank only ${positive} of ${raw.length} answers by popularity`);
  }

  const nY = Math.ceil(0.2 * n);
  const nG = Math.round(0.3 * n);
  const nL = Math.round(0.25 * n);
  ranked.forEach((r, i) => {
    tierOf.set(r, i < nY ? 'yellow' : i < nY + nG ? 'green' : i < nY + nG + nL ? 'latebraker' : 'purple');
  });

  const uses = new Map();
  for (const r of ranked) uses.set(r.popularity, (uses.get(r.popularity) ?? 0) + 1);
  const gemOk = (r) => r.popularity > 0 && uses.get(r.popularity) === 1;
  let eleven = null;
  for (let i = n - 1; i >= 0 && !eleven; i--) if (ranked[i].wiki && gemOk(ranked[i])) eleven = ranked[i];
  for (let i = n - 1; i >= 0 && !eleven; i--) if (gemOk(ranked[i])) eleven = ranked[i];
  if (!eleven) throw new RangeError('no untied answer can be the gem');
  for (const r of oversteerIds(ranked, eleven)) tierOf.set(r, 'oversteer');
  tierOf.set(eleven, 'eleven');

  return raw.map((r) => {
    const tier = tierOf.get(r) ?? 'purple';
    return { ...r, tier, points: POINTS[tier] };
  });
}
