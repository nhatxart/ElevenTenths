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

export function assignTiers(raw) {
  const tierOf = new Map(); // input object -> tier id
  const ranked = raw
    .filter((r) => isNum(r.popularity))
    .sort((a, b) => b.popularity - a.popularity || String(a.answer).localeCompare(String(b.answer), 'en'));
  const n = ranked.length;

  const nY = Math.ceil(0.2 * n);
  const nG = Math.round(0.3 * n);
  const nL = Math.round(0.25 * n);
  ranked.forEach((r, i) => {
    tierOf.set(r, i < nY ? 'yellow' : i < nY + nG ? 'green' : i < nY + nG + nL ? 'latebraker' : 'purple');
  });

  if (n >= 1) {
    let eleven = null;
    for (let i = n - 1; i >= 0; i--) {
      if (ranked[i].wiki) { eleven = ranked[i]; break; }
    }
    eleven ??= ranked[n - 1];
    for (const r of oversteerIds(ranked, eleven)) tierOf.set(r, 'oversteer');
    tierOf.set(eleven, 'eleven');
  }

  return raw.map((r) => {
    const tier = tierOf.get(r) ?? 'purple';
    return { ...r, tier, points: POINTS[tier] };
  });
}
