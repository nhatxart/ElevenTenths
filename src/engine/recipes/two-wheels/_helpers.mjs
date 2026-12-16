// Shared helpers for the two-wheels group. Data comes from English Wikipedia: category
// membership, plus the "By season" tables of the class champion lists (so brand-new champions
// are picked up even before the category is updated). Wikidata's motorcycle rider/season
// modelling is too sparse to use (P1346 on seasons lists the top three, not the champion).
import { nicknameAliases } from '../gt-touring/_helpers.mjs';

const NICKNAMES = {
  'Valentino Rossi': ['The Doctor', 'Doctor', 'Vale'],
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
  'Jonathan Rea': ['Rea', 'Jonny Rea', 'Johnny Rea'],
  'Joan Mir': ['Mir'],
  'Toprak Razgatlıoğlu': ['Toprak'],
  'Freddie Spencer': ['Fast Freddie'],
  'Kevin Schwantz': ['Texas Tornado'],
  'Marc Márquez': ['MM93'],
  'Jorge Lorenzo': ['Por Fuera'],
  'Max Biaggi': ['The Roman Emperor'],
};

const bare = (t) => t.replace(/\s*\([^)]*\)\s*$/, '').trim();
const NOT_PERSON = /records|^List of|season|Championship|Grand Prix$|Template|^Category/i;
// "Dalla Porta", "Di Meglio", "de Puniet", "van der Mark" ...
const PARTICLE_SURNAME = /\s((?:da|de|del|della|dalla|di|dos|van|von|le|la)(?:\s(?:der|den|de))?\s\S+)$/i;

export function toRider(title) {
  let answer = bare(title).replace(/,\s*\d+(?:st|nd|rd|th)\s+Baronet$/i, '').replace(/^Sir\s+/i, '');
  const aliases = NICKNAMES[answer] ? [...NICKNAMES[answer]] : [];
  aliases.push(...nicknameAliases(answer)); // "Mike Hailwood" <-> "Michael Hailwood"
  const m = PARTICLE_SURNAME.exec(answer);
  if (m) aliases.push(m[1]);
  return { answer, aliases, wiki: title };
}

export async function ridersFromCategories(src, cats) {
  const titles = new Set();
  for (const c of cats) for (const t of await src.wiki.categoryMembers(c, { depth: 0, limit: 600 })) titles.add(t);
  return [...titles].filter((t) => !NOT_PERSON.test(t)).map(toRider);
}

// Champions listed in the "By season" table of a class champions list page, read from the
// section's raw wikitext (fast; the HTML parse of these pages is too slow for an 8 s fetch).
// Returns [{ year, title }]. Throws if the table is missing or covers < 90% of the era's
// seasons: this is the completeness source, so a failure must fail the candidate.
const WT = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&origin=*&prop=revisions&rvprop=content&rvslots=main';

function sortnameTitle(args) {
  const pos = [], named = {};
  for (const a of args.split('|')) {
    const m = /^\s*(\w+)\s*=(.*)$/.exec(a);
    if (m) named[m[1].toLowerCase()] = m[2].trim(); else pos.push(a.trim());
  }
  const name = `${pos[0] ?? ''} ${pos[1] ?? ''}`.trim();
  if (pos[2]) return pos[2];
  return named.dab ? `${name} (${named.dab})` : name;
}

export async function champions(src, page, { from = 1949, to = 9999 } = {}) {
  let sec = '';
  for (let n = 1; n <= 6 && !sec; n++) {
    const r = await src.json(`${WT}&titles=${encodeURIComponent(page)}&rvsection=${n}`);
    const w = r?.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ?? '';
    if (/^={2,4}\s*By season\s*={2,4}/i.test(w.trimStart())) sec = w;
  }
  if (!sec) throw new Error(`champions: no "By season" section in ${page}`);
  const out = [];
  for (const row of sec.split(/\n\|-/)) {
    const sn = /\{\{\s*sortname\s*\|([^}]*)\}\}/i.exec(row);
    const y = /(?:^|\n)!(?!scope=col)[^\n]*?\b((?:19|20)\d\d)\b/.exec(row);
    if (!sn || !y) continue;
    const year = Number(y[1]);
    if (year >= from && year <= to) out.push({ year, title: sortnameTitle(sn[1]) });
  }
  const last = Math.min(to, new Date().getFullYear());
  const expected = Math.max(1, last - from + 1);
  const covered = new Set(out.map((c) => c.year)).size;
  if (!out.length || covered / expected < 0.9) {
    throw new Error(`champions: ${page} covers ${covered}/${expected} seasons of ${from}-${to}`);
  }
  return out;
}

// Union of the (era-filtered) list-page champions and the category members. A failure of
// the list page propagates: a category-only set would silently miss new champions.
export async function championRiders(src, { page, cats, from, to }) {
  const titles = new Set();
  for (const c of await champions(src, page, { from, to })) titles.add(c.title);
  for (const c of cats) for (const t of await src.wiki.categoryMembers(c, { depth: 0, limit: 600 })) titles.add(t);
  return [...titles].filter((t) => !NOT_PERSON.test(t)).map(toRider);
}

// Hand-checked town/venue names for circuits whose Wikipedia titles differ from how fans
// say them. Keys are exact category titles.
const VENUE_ALIASES = {
  'Misano World Circuit': ['Misano', 'Misano Marco Simoncelli'],
  'Circuit de la Sarthe': ['Le Mans', 'Bugatti Circuit', 'Circuit Bugatti', 'Circuit de la Sarthe Le Mans'],
  'Circuit Ricardo Tormo': ['Valencia', 'Cheste', 'Circuit de la Comunitat Valenciana'],
  'Mandalika International Street Circuit': ['Mandalika', 'Lombok'],
  'Circuit de Barcelona-Catalunya': ['Catalunya', 'Catalonia', 'Barcelona', 'Montmeló', 'Montmelo'],
  'Algarve International Circuit': ['Portimão', 'Portimao', 'Algarve', 'Autodromo do Algarve'],
  'Circuit of the Americas': ['COTA', 'Austin'],
  'Autódromo Termas de Río Hondo': ['Termas', 'Termas de Rio Hondo', 'Termas de Río Hondo'],
  'Red Bull Ring': ['Spielberg', 'Zeltweg'],
  'Lusail International Circuit': ['Losail', 'Lusail', 'Qatar'],
  'Autódromo Internacional Ayrton Senna (Goiânia)': ['Goiânia', 'Goiania', 'Ayrton Senna'],
  'Circuit de Spa-Francorchamps': ['Spa', 'Spa-Francorchamps'],
  'Circuit de Nevers Magny-Cours': ['Magny-Cours', 'Magny Cours', 'Nevers'],
  'Circuit Paul Ricard': ['Paul Ricard', 'Le Castellet'],
  'Circuito de Jerez': ['Jerez', 'Jerez de la Frontera'],
  'Circuito del Jarama': ['Jarama'],
  'Circuito do Estoril': ['Estoril'],
  'Motegi Circuit': ['Motegi', 'Twin Ring Motegi'],
  'Brno Circuit': ['Brno', 'Masaryk Circuit'],
  'TT Circuit Assen': ['Assen', 'The Cathedral'],
  'Laguna Seca': ['WeatherTech Raceway Laguna Seca', 'Laguna Seca Raceway'],
  'Interlagos Circuit': ['Interlagos', 'Sao Paulo'],
  'Hockenheimring': ['Hockenheim'],
  'Nürburgring': ['Nurburgring', 'Nuerburgring'],
  'Buriram International Circuit': ['Buriram', 'Chang International Circuit'],
  'Indianapolis Motor Speedway': ['Indianapolis', 'Indy'],
  'Daytona International Speedway': ['Daytona'],
  'Isle of Man TT Mountain Course': ['Snaefell Mountain Course', 'Isle of Man', 'Mountain Course'],
  'Autódromo Internacional Nelson Piquet': ['Jacarepaguá', 'Jacarepagua', 'Rio de Janeiro'],
  'Autódromo Oscar y Juan Gálvez': ['Buenos Aires', 'Oscar Galvez'],
  'MotorLand Aragón': ['Motorland Aragon', 'Aragon', 'Alcañiz', 'Alcaniz'],
  'Canadian Tire Motorsport Park': ['Mosport'],
  'Sydney Motorsport Park': ['Eastern Creek', 'Sydney'],
  'Adelaide Street Circuit': ['Adelaide'],
  'Phakisa Freeway': ['Welkom', 'Phakisa'],
  'Reims-Gueux': ['Reims'],
  'Rouen-Les-Essarts': ['Rouen'],
  'Circuit de Charade': ['Charade', 'Clermont-Ferrand'],
  'Automotodrom Grobnik': ['Grobnik'],
  'Montjuïc Circuit': ['Montjuic'],
  'Phillip Island Grand Prix Circuit': ['Phillip Island'],
  'Shanghai International Circuit': ['Shanghai'],
  'Sepang International Circuit': ['Sepang'],
  'Imola Circuit': ['Imola', 'Autodromo Enzo e Dino Ferrari'],
  'Mugello Circuit': ['Mugello'],
  'Monza Circuit': ['Monza'],
  'Silverstone Circuit': ['Silverstone'],
  'Suzuka Circuit': ['Suzuka'],
};

export function toCircuit(title) {
  const answer = bare(title);
  const aliases = new Set(VENUE_ALIASES[title] ?? []);
  // Generic: keep the place name from "<Place> International/World/Street Circuit" etc.
  const trimmed = answer
    .replace(/^(TT Circuit|Circuit de la|Circuit de|Circuit des|Circuit of the|Circuit|Circuito de|Circuito do|Circuito del|Circuito|Autódromo Internacional|Autódromo|Autodromo Internazionale|Autodromo)\s+/i, '')
    .replace(/\s+(Grand Prix Circuit|International Street Circuit|International Circuit|World Circuit|Street Circuit|International Speedway|Motor Speedway|Motorsport Park|Speedway|Circuit|Raceway|Park)$/i, '')
    .trim();
  if (trimmed && trimmed !== answer && trimmed.length >= 4) aliases.add(trimmed);
  aliases.delete(answer);
  return { answer, aliases: [...aliases], wiki: title };
}
