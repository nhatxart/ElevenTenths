import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Formula One engine manufacturers mixes engine builders with teams, sponsors and
// projects that never supplied a race engine. Excluded below. Rebadges that raced under
// their own name (Acer, Playlife, Petronas, TAG, Mugen) are kept consistently.
export const EXCLUDE = new Set([
  'Acer Inc.', 'Aston Martin in Formula One', 'BMW Sauber', 'Cadillac in Formula One',
  'Ford Racing', 'J. A. Prestwich Industries', 'Jaguar Racing (Formula One)', 'Lancia in Formula One',
  'Mercedes AMG High Performance Powertrains', "Propulsion Universelle et Récuperation d'Énergie",
  'Renault Sport F1', 'Formula One engine manufacturer',
  // GM PU is the 2029 plan; Cadillac's 2026 cars used Ferrari engines, so no race engine yet.
  'GM Performance Power Units',
]);
// Short names players type (answer shown = short name).
export const RENAME = {
  'Scuderia Ferrari': 'Ferrari', 'Judd (engine)': 'Judd', 'European (engine)': 'European', 'Acer (engine)': 'Acer',
  'Megatron (engine)': 'Megatron', 'Mercedes-Benz in Formula One': 'Mercedes', 'Yamaha Motor Company': 'Yamaha',
  'Maserati in motorsport': 'Maserati', 'Peugeot Sport': 'Peugeot', 'Mugen Motorsports': 'Mugen',
  'Sauber Petronas Engineering': 'Petronas', 'Asia Motor Technologies France': 'Asiatech', 'Bristol Cars': 'Bristol',
  'Alta Car and Engineering Company': 'Alta', 'Life Racing Engines': 'Life', 'Hart Racing Engines': 'Hart',
  'British Racing Motors': 'BRM', "Techniques d'Avant Garde": 'TAG',
};
export const ALIASES = {
  'Scuderia Ferrari': ['Scuderia Ferrari'], 'Mercedes-Benz in Formula One': ['Mercedes-Benz', 'Mercedes AMG', 'Mercedes-AMG'],
  'British Racing Motors': ['British Racing Motors', 'BRM'], 'Coventry Climax': ['Climax'],
  'Ford in Formula One': ['Ford-Cosworth'], 'Mugen Motorsports': ['Mugen-Honda'], 'Red Bull Powertrains': ['Red Bull Ford', 'Red Bull-Ford'],
  'Sauber Petronas Engineering': ['Petronas Sauber', 'Sauber Petronas'], "Techniques d'Avant Garde": ["Techniques d'Avant Garde", 'TAG-Porsche'],
  'Hart Racing Engines': ['Hart Racing Engines'], 'Offenhauser': ['Offy'], 'Mecachrome': ['Playlife'],
  'Asia Motor Technologies France': ['Asia Motor Technologies', 'Asiatech Motors'], 'Alfa Romeo in Formula One': ['Alfa'],
  'Matra': ['Matra Sports'], 'Pratt & Whitney': ['Pratt and Whitney'], 'Alta Car and Engineering Company': ['Alta Car and Engineering'],
  'Bristol Cars': ['Bristol Aeroplane Company'], 'Life Racing Engines': ['Life Racing'], 'Repco': ['Repco-Brabham'],
};
// Pages outside the category that are known F1 engine suppliers (Matra V12s powered Ligier and Shadow).
const EXTRA_PAGES = ['Matra'];

export default {
  id: 'tech-f1-engine-manufacturer',
  group: 'technical',
  series: 'F1',
  difficulty: 'easy',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a manufacturer that has supplied engines to Formula One teams',
  explain: () => 'Wikipedia category "Formula One engine manufacturers", minus teams and projects that never supplied a race engine.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Formula One engine manufacturers']);
    for (const t of EXTRA_PAGES) if (!titles.includes(t)) titles.push(t);
    return toAnswers(titles, {
      exclude: EXCLUDE,
      rename: (t) => RENAME[t] ?? t.replace(/ in Formula One$/, ''),
      aliases: ALIASES,
    });
  },
};
