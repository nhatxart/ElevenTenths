// Shared SPARQL row -> RawAnswer mapping for Wikidata circuit queries.
// Short names players type that the engine's suffix-stripping would not produce.
const SHORT = {
  'Circuit de la Sarthe': ['Le Mans'],
  'Red Bull Ring': ['Österreichring', 'Osterreichring', 'A1-Ring'],
  'Baku City Circuit': ['Baku'],
  'Marina Bay Street Circuit': ['Marina Bay', 'Singapore'],
  'Albert Park Circuit': ['Albert Park', 'Melbourne'],
  'Circuit de Monaco': ['Monaco', 'Monte Carlo'],
  'Circuit de Pau-Ville': ['Pau'],
  'Jeddah Corniche Circuit': ['Jeddah'],
  'Las Vegas Strip Circuit': ['Las Vegas'],
  'Miami International Autodrome': ['Miami'],
  'Long Beach Street Circuit': ['Long Beach'],
  'Detroit Street Circuit': ['Detroit'],
  'Adelaide Street Circuit': ['Adelaide'],
  'Valencia Street Circuit': ['Valencia'],
  'Circuito da Boavista': ['Boavista'],
  'Guia Circuit': ['Macau', 'Guia'],
  'Pedralbes Circuit': ['Pedralbes'],
  'Montjuïc Circuit': ['Montjuic'],
  'Isle of Man TT Mountain Course': ['Snaefell Mountain Course', 'TT Course'],
  'Silverstone Circuit': ['Silverstone'],
  'Brooklands': ['Brooklands Circuit'],
  'Circuit Gilles Villeneuve': ['Montreal'],
  'Circuit of the Americas': ['COTA'],
  'Autodromo Nazionale Monza': ['Monza'],
  'Circuit de Spa-Francorchamps': ['Spa'],
  'Watkins Glen International': ['Watkins Glen'],
  'Mount Panorama Circuit': ['Bathurst', 'Mount Panorama'],
  'Tempelhof Airport Street Circuit': ['Tempelhof'],
  'Autodrome de Linas-Montlhéry': ['Montlhéry', 'Linas-Montlhéry'],
  'Zeltweg Air Base': ['Zeltweg'],
  'Excel London': ['ExCeL'],
  // Natural names Wikidata has neither as an alias nor as the item's city (checked 2026-12-16).
  'Circuito delle Madonie': ['Targa Florio', 'Madonie'],
  'Reims-Gueux': ['Reims', 'Gueux'],
  "Circuito Cittadino dell'EUR": ['EUR', 'Rome', 'EUR Street Circuit'],
  'Circuit Ricardo Tormo': ['Valencia', 'Cheste'],
  'Dijon-Prenois': ['Dijon', 'Prenois'],
  'Autodromo di Pergusa': ['Pergusa', 'Enna-Pergusa'],
};
// Case-insensitive lookup: Wikidata labels and titles vary ("Detroit street circuit").
const SHORT_LC = new Map(Object.entries(SHORT).map(([k, v]) => [k.toLowerCase(), v]));
const shortFor = (s) => (s ? SHORT_LC.get(s.toLowerCase()) : undefined);
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
export function circuitRows(rows, src) {
  const seen = new Set();
  const out = [];
  for (const b of rows) {
    const wiki = b.article ? src.wiki.titleFromUrl(b.article.value) : undefined;
    // Items with only a `mul` label come back as a Q-id from the label service: use the article title.
    const answer = /^Q\d+$/.test(b.itemLabel.value) ? wiki : b.itemLabel.value;
    if (!wiki || seen.has(wiki)) continue;
    seen.add(wiki);
    const aliases = [...(shortFor(wiki) ?? shortFor(answer) ?? [])];
    if (norm(answer) !== answer) aliases.push(norm(answer));
    out.push({ answer, aliases, wiki, sitelinks: b.sitelinks ? Number(b.sitelinks.value) : undefined });
  }
  return out;
}

// Grand Prix name aliases: the bare place ("Monaco"), the "GP" form ("Monaco GP"), and the old
// name of a renamed event when `renamed` is set (the Mexico City GP was the Mexican GP; the São
// Paulo GP the Brazilian GP). Lists that hold both names as answers leave `renamed` off. A year in the input ("2023 Mexican GP") is handled by the matcher. A bare name shared by
// several answers (three São Paulo GPs) is kept: the matcher gives it to the most popular one.
const RENAMED = { 'Mexico City': ['Mexican', 'Mexico'], 'São Paulo': ['Brazilian', 'Brazil'] };
export function gpAliases(name, { renamed = false } = {}) {
  const m = /^(.+?) Grand Prix( West)?$/.exec(name);
  if (!m) return [];
  const short = m[1] + (m[2] ?? '');
  const out = [short, `${m[1]} GP${m[2] ?? ''}`];
  const [demonym, place] = (renamed && RENAMED[m[1]]) || [];
  if (demonym) out.push(`${demonym} Grand Prix`, `${demonym} GP`, place);
  return out;
}

// Jolpica circuit -> Wikipedia title. Some Jolpica links point at the wrong article:
// - Le Mans 1967 ran on the Bugatti Circuit, which has its own article (not the 24-hour Circuit
//   de la Sarthe).
// - The two Las Vegas ids are crossed: `vegas` (2023 on, the Strip) links into the Las Vegas
//   Grand Prix article, and `las_vegas` (1981-82, the Caesars Palace car park) links to the Strip
//   circuit. The Caesars Palace circuit has no enwiki article of its own (Wikidata Q786639 has no
//   enwiki sitelink, checked 2026-12-16); the Caesars Palace Grand Prix article covers it.
const CIRCUIT_WIKI = { lemans: 'Bugatti Circuit', vegas: 'Las Vegas Strip Circuit', las_vegas: 'Caesars Palace Grand Prix' };
const CIRCUIT_ALIASES = { las_vegas: ['Caesars Palace', 'Caesars Palace Circuit'] };
export function jolpicaCircuitWiki(c, src) {
  return CIRCUIT_WIKI[c?.circuitId] ?? (c?.url ? src.wiki.titleFromUrl(c.url) : undefined);
}
export const jolpicaCircuitAliases = (c) => [...(CIRCUIT_ALIASES[c?.circuitId] ?? [])];

// Category member title -> circuit answer: the title without a "(...)" suffix, plus short names.
export function titleCircuit(title) {
  const answer = title.replace(/ \([^)]*\)$/, '');
  const aliases = [...(shortFor(title) ?? shortFor(answer) ?? [])];
  if (norm(answer) !== answer) aliases.push(norm(answer));
  return { answer, aliases, wiki: title };
}

// Wikidata names for circuits given as enwiki titles: English alternative labels ("Österreichring"
// for the Red Bull Ring) and the label of the city the circuit is located in (P131 a city:
// "Mexico City", "Le Mans"). One SPARQL call. Aliases are extras, so a failure gives no extra
// aliases rather than failing the candidate. Returns Map(title -> string[]).
export async function wikidataAliases(src, titles) {
  const out = new Map();
  if (!titles.length) return out;
  const vals = titles.map((t) => `<https://en.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_')).replace(/'/g, '%27')}>`).join(' ');
  let rows;
  try {
    rows = await src.sparql(`SELECT ?article ?alt ?city WHERE {
  VALUES ?article { ${vals} } ?article schema:about ?item .
  { ?item skos:altLabel ?alt . FILTER(LANG(?alt) = "en") }
  UNION { ?item wdt:P131 ?loc . ?loc wdt:P31/wdt:P279* wd:Q515 ; rdfs:label ?city . FILTER(LANG(?city) = "en") }
}`);
  } catch (e) {
    if (e?.message === 'cancelled') throw e;
    return out;
  }
  for (const r of rows ?? []) {
    const t = r.article?.value ? src.wiki.titleFromUrl(r.article.value) : undefined;
    const v = r.alt?.value ?? r.city?.value;
    if (!t || !v || v.length > 40) continue;
    out.set(t, [...(out.get(t) ?? []), v]);
  }
  return out;
}

// Add wikidataAliases to RawAnswers that carry a wiki title.
export async function withWikidataAliases(src, answers) {
  const extra = await wikidataAliases(src, answers.map((a) => a.wiki).filter(Boolean));
  for (const a of answers) if (extra.has(a.wiki)) a.aliases = [...new Set([...(a.aliases ?? []), ...extra.get(a.wiki)])];
  return answers;
}
