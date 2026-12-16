import { members, toAnswers } from './_helpers.mjs';

// Source: Wikipedia category "Tires" (113 pages: types, companies, valves, tools...).
// Kept: pages whose title is a kind of tyre (ends in tire/tyre/tires) or a racing slick, minus
// a deny-list of companies, products, non-tyre pages and tyre kinds that motorsport does not
// use (aircraft, bicycle, tractor-style and novelty tyres) or that are a compound rather than a
// type (orange oil). What is left is the motorsport set: slick, rain/intermediate, radial,
// cross-ply, run-flat, tubeless, off-road (rally raid), snow (winter rallies) and motorcycle.
export const TYPE_RE = /(\btires?|\btyres?|^Racing slick)$/i;
export const EXCLUDE = new Set([
  // not a kind of tyre
  'Tire', 'Falken Tire', 'Continental tire', 'Dr. Tire', 'Tire Trouble', "Donald's Tire Trouble", 'Flat tire', 'Tire fire',
  'Formula One tyres', 'Uniroyal Giant Tire', 'Goodyear Polyglas tire', 'Blowout (tire)', 'Spare tire', 'Inner tube',
  'Template:Tires', 'Outline of tires', 'Dunlop Tyres', 'BFGoodrich', 'Pirelli Cinturato',
  // not used in motorsport, or a compound rather than a type
  'Aircraft tire', 'Bicycle tire', 'Orange oil tires', 'Airless tire', 'Balloon tire', 'Low rolling resistance tire',
  'Paddle tire', 'Tubular tyre', 'Tundra tire', 'Whitewall tire',
]);
const ALIASES = {
  'Racing slick': ['Slick', 'Slicks', 'Slick tyre', 'Dry tyre'],
  // Wikipedia's "Intermediate tyre" redirects to the intermediates section of "Rain tyre".
  'Rain tyre': ['Wet tyre', 'Wet tire', 'Wets', 'Wet weather tyre', 'Rain tire', 'Intermediate', 'Intermediates', 'Intermediate tyre', 'Intermediate tire', 'Inters', 'Inter'],
  'Radial tire': ['Radial', 'Radials', 'Radial tyre'],
  'Cross ply tyre': ['Cross ply', 'Crossply', 'Bias ply', 'Bias-ply tyre', 'Bias tire'],
  'Snow tire': ['Winter tyre', 'Winter tire', 'Snow tyre', 'Winter tires', 'Studded tyre', 'Studded tire'],
  'Run-flat tire': ['Runflat', 'Run flat', 'Run-flat tyre', 'Run flat tyre'],
  'Tubeless tire': ['Tubeless', 'Tubeless tyre'],
  'Off-road tire': ['Off road tyre', 'Offroad tyre', 'Off-road tyre', 'Mud tyre'],
  'Motorcycle tyre': ['Motorbike tyre', 'Motorcycle tire'],
};

export default {
  id: 'tech-tyre-type',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'mid',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a type or construction of tyre used in motorsport (not a brand or compound)',
  explain: () => 'Tyre-type pages from Wikipedia category "Tires", minus companies, non-tyre pages and tyres motorsport does not use (aircraft, bicycle...).',
  async resolve(p, src) {
    const seen = (await members(src, 'Tires')).filter((t) => !EXCLUDE.has(t) && TYPE_RE.test(t));
    return toAnswers(seen, { aliases: ALIASES });
  },
};
