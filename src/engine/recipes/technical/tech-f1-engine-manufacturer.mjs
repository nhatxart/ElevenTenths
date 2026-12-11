import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Formula One engine manufacturers mixes engine builders with teams, sponsors and
// never-supplied projects. Excluded: teams/brands that did not supply engines to other
// entrants or never raced (see docs/research/technical.md).
const EXCLUDE = new Set([
  'Acer Inc.', 'Acer (engine)', 'Aston Martin in Formula One', 'Borgward', 'BMW Sauber', 'Cadillac in Formula One',
  'Ford Racing', 'J. A. Prestwich Industries', 'Jaguar Racing (Formula One)', 'Lancia in Formula One',
  'Mercedes AMG High Performance Powertrains', 'Propulsion Universelle et Récuperation d\'Énergie',
  'Renault Sport F1', 'Formula One engine manufacturer',
]);
const RENAME = {
  'Scuderia Ferrari': 'Ferrari', 'Judd (engine)': 'Judd', 'European (engine)': 'European',
  'Mercedes-Benz in Formula One': 'Mercedes-Benz', 'Yamaha Motor Company': 'Yamaha', 'Maserati in motorsport': 'Maserati',
  'Peugeot Sport': 'Peugeot', 'Ford in Formula One': 'Ford', 'Honda in Formula One': 'Honda', 'Renault in Formula One': 'Renault',
  'BMW in Formula One': 'BMW', 'Toyota in Formula One': 'Toyota', 'Porsche in Formula One': 'Porsche', 'Alfa Romeo in Formula One': 'Alfa Romeo',
  'Mugen Motorsports': 'Mugen', 'Sauber Petronas Engineering': 'Petronas', 'Red Bull Powertrains': 'Red Bull Powertrains',
};
const ALIASES = {
  'Scuderia Ferrari': ['Scuderia Ferrari'], 'Mercedes-Benz in Formula One': ['Mercedes', 'Mercedes AMG', 'Mercedes-AMG'],
  'British Racing Motors': ['BRM'], 'Coventry Climax': ['Climax'], 'Ford in Formula One': ['Ford-Cosworth'],
  'Mugen Motorsports': ['Mugen-Honda'], 'Red Bull Powertrains': ['Red Bull Ford'], 'Sauber Petronas Engineering': ['Petronas Sauber'],
  'Techniques d\'Avant Garde': ['TAG'], 'Hart Racing Engines': ['Hart'], 'Offenhauser': ['Offy'],
  'Mecachrome': ['Mecachrome', 'Playlife'], 'Zakspeed': ['Zakspeed'],
};

export default {
  id: 'tech-f1-engine-manufacturer',
  group: 'technical',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a manufacturer that has supplied engines to Formula One teams',
  explain: () => 'Wikipedia category "Formula One engine manufacturers", minus teams and projects that never supplied engines.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Formula One engine manufacturers']);
    return toAnswers(titles, {
      exclude: EXCLUDE,
      rename: (t) => RENAME[t] ?? t.replace(/ in Formula One$/, ''),
      aliases: ALIASES,
    });
  },
};
