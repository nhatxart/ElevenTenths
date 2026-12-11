import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Formula One engines (75 pages): engine families/models (Cosworth DFV, Honda RA16...).
const EXCLUDE = new Set(['Formula One engines']);
const ALIASES = {
  'Cosworth DFV': ['DFV', 'Ford Cosworth DFV', 'Ford-Cosworth DFV'],
  'Cosworth DFR': ['DFR'], 'Cosworth DFY': ['DFY'], 'Cosworth DFZ': ['DFZ'],
  'Ford-Cosworth HB engine': ['Ford HB', 'Cosworth HB', 'HB'],
  'TAG P01': ['TAG-Porsche', 'TAG Porsche', 'TAG Porsche P01'],
  'Renault RS engine': ['Renault RS', 'Renault turbo'],
  'Repco-Brabham V8': ['Repco V8', 'Repco'],
  'Ferrari Lampredi engine': ['Lampredi'], 'Ferrari Colombo engine': ['Colombo V12'],
  'Mercedes V6 hybrid Formula One power unit': ['Mercedes PU', 'Mercedes V6 hybrid', 'Mercedes power unit'],
  'Ferrari V6 hybrid Formula One power unit': ['Ferrari V6 hybrid', 'Ferrari power unit'],
  'Honda V6 hybrid Formula One power unit': ['Honda V6 hybrid', 'Honda power unit'],
  'Renault V6 hybrid Formula One power unit': ['Renault V6 hybrid', 'Renault power unit'],
  'Red Bull Ford V6 hybrid Formula One power unit': ['Red Bull Ford V6'],
  'Audi V6 hybrid Formula One power unit': ['Audi power unit', 'Audi V6'],
  'Ferrari flat-12 engine': ['Ferrari flat-12', 'Ferrari 312B engine', 'Ferrari boxer 12'],
};

export default {
  id: 'tech-f1-engine-model',
  group: 'technical',
  series: 'F1',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name an engine family or model that has powered Formula One cars',
  explain: () => 'Wikipedia category "Formula One engines" (specific engine families/models).',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Formula One engines']);
    return toAnswers(titles, {
      exclude: EXCLUDE,
      rename: (t) => t.replace(/ engine$/, ''),
      aliases: ALIASES,
    });
  },
};
