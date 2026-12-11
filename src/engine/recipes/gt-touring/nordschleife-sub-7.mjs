// Production/road cars on Wikipedia's "List of Nürburgring Nordschleife lap times"
// (first table: production cars, sorted by time). Laps of any recorded length
// under the threshold count (as listed by Wikipedia). Rows are read
// from the MediaWiki parse API HTML; the table is found by its header text.
import { pageHtml, parseTables, findTable, cellLinks, stripTags, ascii } from './_helpers.mjs';

const LIMITS = [
  { secs: 420, label: '7:00' },
  { secs: 430, label: '7:10' },
  { secs: 440, label: '7:20' },
];
const toSecs = (s) => { const m = /(\d+):(\d+(?:\.\d+)?)/.exec(s); return m ? +m[1] * 60 + +m[2] : NaN; };

export default {
  id: 'nordschleife-road-car-under-limit',
  group: 'gt-touring',
  series: 'Nürburgring',
  difficulty: 'easy',
  params: (rng) => rng.pick(LIMITS),
  prompt: (p) => `Name a car with a Nordschleife lap under ${p.label} on Wikipedia's production-car list`,
  explain: (p) => `Vehicles in Wikipedia's "List of Nürburgring Nordschleife lap times" production-car table with a recorded lap under ${p.label}.`,
  async resolve(p, src) {
    const t = findTable(parseTables(await pageHtml(src, 'List of Nürburgring Nordschleife lap times')), /^Length.*\| Time \| Vehicle/);
    if (!t) throw new Error('lap time table not found');
    const out = [];
    const seen = new Set();
    for (const row of t.slice(1)) {
      if (row.length < 4) continue;
      if (!(toSecs(stripTags(row[1])) < p.secs)) continue;
      const full = stripTags(row[2]).replace(/\s*\[.*$/, '').trim();
      if (!full) continue;
      const links = cellLinks(row[2]).filter((l) => !/Manthey|Racing|Motorsport/i.test(l.title));
      const answer = full.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      const key = answer.toLowerCase();
      if (!answer || seen.has(key)) continue;
      seen.add(key);
      const aliases = new Set();
      if (full !== answer) aliases.add(full);
      if (ascii(answer) !== answer) aliases.add(ascii(answer));
      const model = answer.split(' ').slice(1).join(' ');
      if (model.length > 4) aliases.add(model); // "911 GT2 RS" without the make
      out.push({ answer, aliases: [...aliases], wiki: links[0]?.title });
    }
    return out;
  },
};
