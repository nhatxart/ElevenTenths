// Live probe: Williams race winners with 30-day Wikipedia pageviews.
import { makeSources, titleFromUrl } from '../src/engine/sources.mjs';

const src = makeSources({ fetch: globalThis.fetch, env: 'node' });
const mr = await src.jolpica('constructors/williams/results/1/drivers');
const drivers = mr.DriverTable.Drivers;
const byTitle = new Map(drivers.filter(d => d.url).map(d => [titleFromUrl(d.url), `${d.givenName} ${d.familyName}`]));
const views = await src.wiki.pageviews([...byTitle.keys()]);
const rows = [...byTitle].map(([t, name]) => ({ name, views: views.get(t) ?? 0 })).sort((a, b) => b.views - a.views);
console.log(`Williams winners: ${drivers.length}`);
for (const r of rows) console.log(String(r.views).padStart(8), r.name);
