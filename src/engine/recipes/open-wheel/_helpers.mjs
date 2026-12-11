// Shared helpers for open-wheel recipes.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One extra attempt after 1.5 s on 429/transient errors (the engine also backs off).
export async function retry(fn, tries = 2) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); } catch (e) {
      last = e;
      if (e?.status !== 429 && !e?.retryable) throw e;
      await sleep(1500);
    }
  }
  throw last;
}

export const jolpica = (src, path) => retry(() => src.jolpica(path));

// Jolpica driver object -> RawAnswer
// Jolpica links a few drivers to disambiguation pages; point those at the right article.
const WIKI_FIX = { 'Tony Brooks': 'Tony Brooks (racing driver)' };
export function driverAnswer(d, src) {
  const answer = `${d.givenName} ${d.familyName}`.trim();
  const wiki = d.url ? src.wiki.titleFromUrl(d.url) : undefined;
  return { answer, aliases: [d.familyName], wiki: WIKI_FIX[wiki] ?? wiki };
}

// Merge answers by wiki title / name, dropping duplicates.
export function uniqueDrivers(list, src) {
  const seen = new Map();
  for (const d of list) if (!seen.has(d.driverId ?? d.familyName + d.givenName)) seen.set(d.driverId ?? d.familyName + d.givenName, driverAnswer(d, src));
  return [...seen.values()];
}

export const CIRCUITS = [
  { id: 'monza', name: 'Monza' },
  { id: 'monaco', name: 'Monaco' },
  { id: 'suzuka', name: 'Suzuka' },
  { id: 'spa', name: 'Spa-Francorchamps' },
  { id: 'silverstone', name: 'Silverstone' },
  { id: 'interlagos', name: 'Interlagos' },
  { id: 'hungaroring', name: 'the Hungaroring' },
  { id: 'albert_park', name: 'Albert Park' },
  { id: 'catalunya', name: 'Barcelona-Catalunya' },
  { id: 'red_bull_ring', name: 'the Red Bull Ring' },
];

// Jolpica files the 1950-60 Indianapolis 500 as World Championship rounds (circuitId 'indianapolis').
// Those are not Grands Prix, so recipes about "Grand Prix" results skip them.
export const isIndy500Round = (race) => race?.Circuit?.circuitId === 'indianapolis' && Number(race.season) <= 1960;
