import { members, toAnswers } from './_helpers.mjs';

// Source: Wikipedia category "Tires" (113 pages: types, companies, valves, tools...).
// Kept: pages whose title is a kind of tyre (ends in tire/tyre/tires) or a racing slick.
export const TYPE_RE = /(\btires?|\btyres?|^Racing slick)$/i;
export const EXCLUDE = new Set([
  'Tire', 'Falken Tire', 'Continental tire', 'Dr. Tire', 'Tire Trouble', "Donald's Tire Trouble", 'Flat tire', 'Tire fire',
  'Formula One tyres', 'Uniroyal Giant Tire', 'Goodyear Polyglas tire', 'Blowout (tire)', 'Spare tire', 'Inner tube',
  'Template:Tires', 'Outline of tires', 'Dunlop Tyres', 'BFGoodrich', 'Pirelli Cinturato',
]);
const ALIASES = {
  'Racing slick': ['Slick', 'Slicks', 'Slick tyre', 'Dry tyre'],
  'Rain tyre': ['Wet tyre', 'Wet tire', 'Wets', 'Wet weather tyre', 'Rain tire'],
  'Radial tire': ['Radial', 'Radials', 'Radial tyre'],
  'Cross ply tyre': ['Cross ply', 'Crossply', 'Bias ply', 'Bias-ply tyre', 'Bias tire'],
  'Snow tire': ['Winter tyre', 'Winter tire', 'Snow tyre', 'Winter tires'],
  'Run-flat tire': ['Runflat', 'Run flat', 'Run-flat tyre', 'Run flat tyre'],
  'Tubeless tire': ['Tubeless', 'Tubeless tyre'],
  'Airless tire': ['Airless tyre', 'Non-pneumatic tire', 'Tweel'],
  'Off-road tire': ['Off road tyre', 'Offroad tyre', 'Off-road tyre', 'Mud tyre'],
  'Low rolling resistance tire': ['Low rolling resistance tyre', 'Eco tyre', 'Green tyre'],
  'Motorcycle tyre': ['Motorbike tyre', 'Motorcycle tire'],
  'Aircraft tire': ['Aircraft tyre'],
  'Bicycle tire': ['Bicycle tyre', 'Bike tyre'],
};

export default {
  id: 'tech-tyre-type',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'mid',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a type or construction of tyre (not a brand)',
  explain: () => 'Tyre-type pages from Wikipedia category "Tires" (companies and non-tyre pages excluded).',
  async resolve(p, src) {
    const seen = (await members(src, 'Tires')).filter((t) => !EXCLUDE.has(t) && TYPE_RE.test(t));
    return toAnswers(seen, { aliases: ALIASES });
  },
};
