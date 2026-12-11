// Shared helpers for the two-wheels group. Data comes from English Wikipedia category
// membership (Wikidata's rider/season modelling for motorcycle racing is too sparse).
const NICKNAMES = {
  'Valentino Rossi': ['The Doctor', 'Vale'],
  'Nicky Hayden': ['Kentucky Kid'],
  'Carl Fogarty': ['Foggy'],
  'Giacomo Agostini': ['Ago'],
  'Mike Hailwood': ['Mike the Bike'],
  'Fabio Quartararo': ['El Diablo'],
  'Francesco Bagnaia': ['Pecco'],
  'Loris Capirossi': ['Capirex'],
  'Marco Simoncelli': ['SuperSic', 'Sic'],
  'Kenny Roberts': ['King Kenny'],
  'Joey Dunlop': ['Yer Maun'],
  'John McGuinness': ['Morecambe Missile'],
  'Jonathan Rea': ['Jonny Rea', 'Johnny Rea'],
  'Toprak Razgatlıoğlu': ['Toprak', 'Toprak Razgatlioglu'],
  'Freddie Spencer': ['Fast Freddie'],
  'Kevin Schwantz': ['Texas Tornado'],
  'Barry Sheene': ['Barry Sheen'],
  'Marc Márquez': ['MM93', 'Marc Marquez'],
  'Jorge Lorenzo': ['Por Fuera'],
  'Max Biaggi': ['The Roman Emperor'],
  'Casey Stoner': ['Rocket Casey'],
};

const bare = (t) => t.replace(/\s*\([^)]*\)\s*$/, '').trim();
const NOT_PERSON = /records|^List of|season|Championship|Grand Prix$|Template|^Category/i;

export function toRider(title) {
  const answer = bare(title);
  const aliases = NICKNAMES[answer] ? [...NICKNAMES[answer]] : [];
  return { answer, aliases, wiki: title };
}

export async function ridersFromCategories(src, cats) {
  const titles = new Set();
  for (const c of cats) for (const t of await src.wiki.categoryMembers(c, { depth: 0, limit: 600 })) titles.add(t);
  return [...titles].filter((t) => !NOT_PERSON.test(t)).map(toRider);
}

export function toCircuit(title) {
  const answer = bare(title);
  const aliases = new Set();
  const trimmed = answer
    .replace(/^(TT Circuit|Circuit de la|Circuit de|Circuit des|Circuit of the|Circuit|Circuito de|Circuito do|Circuito|Autódromo Internacional|Autódromo|Autodromo Internazionale|Autodromo)\s+/i, '')
    .replace(/\s+(International Circuit|International Speedway|Motor Speedway|Speedway|Circuit|Park|Raceway)$/i, '')
    .replace(/^(Ayrton Senna)\s.*$/i, '$1')
    .trim();
  if (trimmed && trimmed !== answer && trimmed.length >= 4) aliases.add(trimmed);
  return { answer, aliases: [...aliases], wiki: title };
}
