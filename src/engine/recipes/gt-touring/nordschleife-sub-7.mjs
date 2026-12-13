// Production/road cars on Wikipedia's "List of Nürburgring Nordschleife lap times"
// (first table: production cars, sorted by time). Laps of any recorded length
// under the threshold count (as listed by Wikipedia). Rows are read
// from the MediaWiki parse API HTML; the table is found by its header text.
import { pageTables, findTable, cellLinks, stripTags, ascii } from './_helpers.mjs';

const LIMITS = [
  { secs: 420, label: '7:00' },
  { secs: 430, label: '7:10' },
  { secs: 440, label: '7:20' },
];
// Headline models whose table cell is unlinked. Without a `wiki` title they would
// get no pageviews and be mis-tiered as rare. Where Wikipedia has a redirect named
// after the exact model ("Ferrari 488 Pista" -> "Ferrari 488#488 Pista") the
// redirect is used: pageviews and the gem fact follow it, and the engine's
// wiki-title auto-alias stays the model itself rather than a different car
// ("McLaren 570S" for the 600LT would be wrong). Verified 2026-12-11.
const WIKI = {
  'Porsche 911 GT3 RS': 'Porsche 911 GT3 RS', // -> Porsche 911 GT3
  'Porsche 911 GT2 RS': 'Porsche 911 GT2 RS', // -> Porsche 911 GT2
  'Mercedes-AMG GT R': 'Mercedes-AMG GT R', // -> Mercedes-AMG GT
  'Mercedes-AMG GT R Pro': 'Mercedes-AMG GT R', // same article section
  'Mercedes-AMG GT Black Series': 'Mercedes-AMG GT', // no redirect exists
  'Lamborghini Aventador SVJ': 'Lamborghini Aventador SVJ', // -> Lamborghini Aventador
  'Lamborghini Huracán Performante': 'Lamborghini Huracán Performante', // -> Lamborghini Huracán
  'Ferrari 488 Pista': 'Ferrari 488 Pista', // -> Ferrari 488
  'McLaren 600LT': 'McLaren 600LT', // -> McLaren 570S
  'Lexus LFA': 'Lexus LFA',
  'Chevrolet Corvette C6 ZR1': 'Chevrolet Corvette (C6)',
};
// Trailing words that would become a stray one-word auto-alias ("Package",
// "Sport") are moved into a parenthetical: "Lexus LFA (Nürburgring Package)".
const TRIM_TAIL = /\s+((?:with\s+Track|Nürburgring)\s+Package|Sport)$/;
// "Porsche 911 GT2 RS Manthey Performance Kit" is the same road car with a
// dealer-fitted kit: it is merged into the base model, the kit name an alias.
const KIT = /\s+Manthey(?:\s+Performance)?\s+Kit$/i;
// "Lamborghini Aventador SVJ LP770-4" -> "Lamborghini Aventador SVJ".
const LP = /\s+LP\s?\d{3}-\d$/;

const toSecs = (s) => { const m = /(\d+):(\d+(?:\.\d+)?)/.exec(s); return m ? +m[1] * 60 + +m[2] : NaN; };

export default {
  id: 'nordschleife-road-car-under-limit',
  group: 'gt-touring',
  series: 'Nürburgring',
  difficulty: 'easy',
  params: (rng) => rng.pick(LIMITS),
  prompt: (p) => `Name a car with a Nordschleife lap under ${p.label} on Wikipedia's production-car list`,
  explain: (p) => `Vehicles in Wikipedia's "List of Nürburgring Nordschleife lap times" production-car table with a recorded lap under ${p.label} (Manthey-kit laps count for the base model).`,
  async resolve(p, src) {
    const t = findTable(await pageTables(src, 'List of Nürburgring Nordschleife lap times'), /^Length.*\| Time \| Vehicle/);
    if (!t) throw new Error('lap time table not found');
    const out = [];
    const byKey = new Map();
    for (const row of t.slice(1)) {
      if (row.length < 4) continue;
      if (!(toSecs(stripTags(row[1])) < p.secs)) continue;
      const full = stripTags(row[2]).replace(/\s*\[.*$/, '').trim();
      if (!full) continue;
      const links = cellLinks(row[2]).filter((l) => !/Manthey|Racing|Motorsport/i.test(l.title));
      const listed = full.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      const plain = listed.replace(KIT, '').replace(LP, '').trim();
      if (!plain) continue;
      const tail = TRIM_TAIL.exec(plain);
      const core = tail ? plain.slice(0, tail.index) : plain; // "Lexus LFA"
      const answer = tail ? `${core} (${tail[1]})` : plain;
      const aliases = new Set();
      if (full !== answer) aliases.add(full);
      if (listed !== answer) aliases.add(listed);
      if (plain !== answer) aliases.add(plain);
      if (ascii(answer) !== answer) aliases.add(ascii(answer));
      const model = plain.split(' ').slice(1).join(' ');
      if (model.length > 4) aliases.add(model); // "911 GT2 RS" without the make
      const wiki = WIKI[plain] ?? WIKI[core] ?? links[0]?.title;
      const key = answer.toLowerCase();
      const prev = byKey.get(key);
      if (prev) { // same model listed again (kit or older lap): merge
        for (const a of aliases) if (a !== prev.answer) prev.aliases.push(a);
        prev.wiki ??= wiki;
        continue;
      }
      const a = { answer, aliases: [...aliases], wiki };
      byKey.set(key, a);
      out.push(a);
    }
    for (const a of out) a.aliases = [...new Set(a.aliases)];
    return out;
  },
};
