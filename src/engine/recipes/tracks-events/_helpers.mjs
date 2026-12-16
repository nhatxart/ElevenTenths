// Shared SPARQL row -> RawAnswer mapping for Wikidata circuit queries.
// Short names players type that the engine's suffix-stripping would not produce.
const SHORT = {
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

// Jolpica circuit -> Wikipedia title. Two Jolpica links point at a section of another article:
// Le Mans 1967 ran on the Bugatti Circuit, which has its own article (not the 24-hour Circuit de
// la Sarthe), and the Las Vegas Strip circuit links into the Las Vegas Grand Prix article.
const CIRCUIT_WIKI = { lemans: 'Bugatti Circuit', vegas: 'Las Vegas Strip Circuit' };
export function jolpicaCircuitWiki(c, src) {
  return CIRCUIT_WIKI[c?.circuitId] ?? (c?.url ? src.wiki.titleFromUrl(c.url) : undefined);
}
