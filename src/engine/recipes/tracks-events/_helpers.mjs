// Shared SPARQL row -> RawAnswer mapping for Wikidata circuit queries.
// Short names players type that the engine's suffix-stripping would not produce.
const SHORT = {
  'Baku City Circuit': ['Baku'],
  'Marina Bay Street Circuit': ['Marina Bay', 'Singapore'],
  'Albert Park Circuit': ['Albert Park', 'Melbourne'],
  'Circuit de Monaco': ['Monaco', 'Monte Carlo'],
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
    const aliases = [...(SHORT[wiki] ?? SHORT[answer] ?? [])];
    if (norm(answer) !== answer) aliases.push(norm(answer));
    out.push({ answer, aliases, wiki, sitelinks: b.sitelinks ? Number(b.sitelinks.value) : undefined });
  }
  return out;
}
