// Shared helpers for open-wheel recipes.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Jolpica / Wikipedia rate-limit bursts; retry a couple of times with backoff.
export async function retry(fn, tries = 5) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); } catch (e) {
      last = e;
      if (e?.status !== 429 && !e?.retryable) throw e;
      await sleep(1500 * (i + 1));
    }
  }
  throw last;
}

export const jolpica = (src, path) => retry(() => src.jolpica(path));

// Jolpica driver object -> RawAnswer
export function driverAnswer(d, src) {
  const answer = `${d.givenName} ${d.familyName}`.trim();
  return { answer, aliases: [d.familyName], wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined };
}

// Merge answers by wiki title / name, dropping duplicates.
export function uniqueDrivers(list, src) {
  const seen = new Map();
  for (const d of list) if (!seen.has(d.driverId ?? d.familyName + d.givenName)) seen.set(d.driverId ?? d.familyName + d.givenName, driverAnswer(d, src));
  return [...seen.values()];
}

export const CIRCUITS = [
  { id: 'monza', name: 'Monza', gp: 'Italian Grand Prix at Monza' },
  { id: 'monaco', name: 'Monaco', gp: 'Monaco Grand Prix' },
  { id: 'suzuka', name: 'Suzuka', gp: 'Japanese Grand Prix at Suzuka' },
  { id: 'spa', name: 'Spa-Francorchamps', gp: 'Belgian Grand Prix at Spa-Francorchamps' },
  { id: 'silverstone', name: 'Silverstone', gp: 'British Grand Prix at Silverstone' },
  { id: 'interlagos', name: 'Interlagos', gp: 'Brazilian Grand Prix at Interlagos' },
  { id: 'hungaroring', name: 'the Hungaroring', gp: 'Hungarian Grand Prix' },
  { id: 'albert_park', name: 'Albert Park', gp: 'Australian Grand Prix at Albert Park' },
  { id: 'catalunya', name: 'Barcelona-Catalunya', gp: 'Spanish Grand Prix at Barcelona-Catalunya' },
  { id: 'red_bull_ring', name: 'the Red Bull Ring', gp: 'Austrian Grand Prix at the Red Bull Ring' },
];
