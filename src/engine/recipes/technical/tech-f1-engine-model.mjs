import { members, toAnswers } from './_helpers.mjs';

// Category:Formula One engines (75 pages): engine families/models (Cosworth DFV, Honda RA16...).
// Coverage limit: only engines with their own Wikipedia page in this category are accepted
// (no Mugen-Honda MF-301, Climax FWMV, Ilmor or Ferrari 056 pages, for example).
export const EXCLUDE = new Set(['Formula One engines']);

// "Ferrari V12 F1 engine" -> "Ferrari V12"; "Cosworth DFV" unchanged. Keeps "Ferrari V12" and
// "Ferrari V10" distinct.
export const rename = (t) => {
  let n = t.replace(/ Formula One power unit$/, '').replace(/ engine$/, '');
  if (n !== t && / F1$/.test(n) && n.split(' ').length > 2) n = n.replace(/ F1$/, ''); // "Ferrari V12 F1" -> "Ferrari V12"; "Yamaha F1" kept
  return n;
};

// Aliases derived from the title: per-part names for "A / B" titles ("BMW E41 / P80",
// "Cosworth JD / VJ", "Cosworth TJ / CA") and the title without " engine".
export function derivedAliases(title) {
  const name = rename(title);
  const out = new Set();
  if (title !== name) out.add(title);
  if (name.includes(' / ')) {
    const [first, ...rest] = name.split(' / ').map((s) => s.trim());
    const prefix = first.split(' ').slice(0, -1).join(' ');
    out.add(first);
    for (const r of rest) out.add(r.includes(' ') || !prefix ? r : `${prefix} ${r}`);
  }
  return [...out].filter((a) => a !== name);
}

const ALIASES = {
  // Bare "Cosworth"/"Cosworth V8"/"Ford Cosworth" go to the DFV, by far the best-known Cosworth F1
  // engine; without these exact aliases the fuzzy matcher credited an arbitrary page (CR, JD / VJ, HB).
  'Cosworth DFV': ['DFV', 'Ford Cosworth DFV', 'Ford-Cosworth DFV', 'Cosworth Ford DFV', 'Cosworth', 'Cosworth V8', 'Ford Cosworth', 'Ford-Cosworth', 'Ford Cosworth V8', 'Ford-Cosworth V8'],
  'Cosworth DFR': ['DFR'], 'Cosworth DFY': ['DFY'], 'Cosworth DFZ': ['DFZ'],
  'Ford-Cosworth HB engine': ['Ford HB', 'Cosworth HB', 'Ford-Cosworth HB', 'Ford Cosworth HB'],
  'Ford-Cosworth EC / ED engine': ['Ford-Cosworth EC', 'Ford-Cosworth ED', 'Ford Cosworth EC', 'Ford Cosworth ED'],
  'TAG P01': ['TAG-Porsche', 'TAG Porsche', 'TAG Porsche P01', 'TAG-Porsche P01'],
  'Renault RS engine': ['Renault RS', 'Renault EF-RS', 'Renault V10', 'Renault V8'],
  'Renault EF-Type engine': ['Renault EF', 'Renault turbo', 'Renault turbo V6'],
  'Repco-Brabham V8': ['Repco V8', 'Repco Brabham', 'Repco 620'],
  'Ferrari Lampredi engine': ['Lampredi'], 'Ferrari Colombo engine': ['Colombo V12'],
  'BRM P75': ['BRM H16', 'H16', 'BRM H-16'],
  'British Racing Motors V16': ['BRM V16'],
  'BRM V12 engine': ['BRM V12'], 'BRM V8 engine': ['BRM V8'],
  'Mercedes-Benz FO engine': ['Mercedes FO 108', 'Mercedes FO 110', 'Mercedes-Benz FO 110', 'Mercedes FO', 'Mercedes FO 108V', 'Mercedes V8', 'Mercedes-Benz V8', 'Mercedes V10', 'Mercedes-Benz V10', 'Ilmor-Mercedes'],
  'Mercedes V6 hybrid Formula One power unit': ['Mercedes PU', 'Mercedes V6 hybrid', 'Mercedes power unit', 'Mercedes V6'],
  'Ferrari V6 hybrid Formula One power unit': ['Ferrari V6 hybrid', 'Ferrari power unit'],
  // 'Honda V6' would otherwise fuzzy-match 'Honda V8'; the hybrid is the Honda V6 players mean.
  'Honda V6 hybrid Formula One power unit': ['Honda V6 hybrid', 'Honda power unit', 'Honda V6'],
  'Renault V6 hybrid Formula One power unit': ['Renault V6 hybrid', 'Renault power unit'],
  'Red Bull Ford V6 hybrid Formula One power unit': ['Red Bull Ford V6', 'Red Bull Ford power unit'],
  'Audi V6 hybrid Formula One power unit': ['Audi power unit', 'Audi V6'],
  'Ferrari turbocharged V6 F1 engine': ['Ferrari turbo V6'],
  'Ferrari flat-12 engine': ['Ferrari flat-12', 'Ferrari boxer 12', 'Ferrari 312B engine'],
  'Honda RA16 engine': ['Honda RA 16'],
  // No 'Judd V8' alias: the CV and EV are both Judd V8s, so it names neither page.
  'Zakspeed 1500/4': ['Zakspeed 1500'],
};

export default {
  id: 'tech-f1-engine-model',
  group: 'technical',
  series: 'F1',
  // mid (was deep): see the difficulty balance note in index.mjs.
  difficulty: 'mid',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name an engine family or model that has powered Formula One cars',
  explain: () => 'Wikipedia category "Formula One engines" (engines with their own page).',
  async resolve(p, src) {
    const titles = await members(src, 'Formula One engines');
    const answers = toAnswers(titles, { exclude: EXCLUDE, rename, aliases: ALIASES });
    for (const a of answers) a.aliases = [...new Set([...a.aliases, ...derivedAliases(a.wiki)])];
    return answers;
  },
};
