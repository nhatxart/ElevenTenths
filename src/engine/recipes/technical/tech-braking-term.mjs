import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Vehicle braking technologies is noisy (fluids, companies, aircraft, trucks,
// roller coasters, non-brake electronics). Explicit exclusion set below.
const EXCLUDE = new Set([
  'Active rollover protection', 'Bicycle brake', 'Brake (roller coaster)', 'Brake cleaner', 'DOT 3', 'DOT 4', 'DOT 5', 'DOT 5.1',
  'Drive by wire', 'Engineered materials arrestor system', 'Ford TowCommand', 'Jacobs Vehicle Systems', 'LHM (hydraulic fluid)',
  'LHS (hydraulic fluid)', 'List of aircraft braking systems', 'Maxaret', 'Motorcycle Stability Control', 'Parking pawl',
  'Retarder (mechanical engineering)', 'Runaway truck ramp', 'Trailer brake controller', 'Transmission brake',
  'WABCO Vehicle Control Systems', 'WVA number', 'Compression release engine brake', 'Air brake (road vehicle)',
  'Electronically controlled brake', 'Brake fluid pressure sensor',
]);
const RENAME = { 'Anti-lock braking system': 'Anti-lock braking system', 'Brake': 'Brake' };
const ALIASES = {
  'Anti-lock braking system': ['ABS', 'Anti-lock brakes', 'Antilock brakes'],
  'Electronic brakeforce distribution': ['EBD', 'Electronic brake force distribution'],
  'Emergency brake assist': ['Brake assist', 'BAS'],
  'Disc brake': ['Disc brakes', 'Brake disc', 'Brake disk', 'Disk brake'],
  'Drum brake': ['Drum brakes'],
  'Brake': ['Brakes'],
  'Brake pad': ['Brake pads'],
  'Brake shoe': ['Brake shoes'],
  'Brake lining': ['Brake linings'],
  'Parking brake': ['Handbrake', 'Hand brake', 'Emergency brake', 'E-brake'],
  'Power brakes': ['Power brake', 'Brake booster', 'Servo brake'],
  'Vacuum servo': ['Brake servo', 'Brake booster'],
  'Brake-by-wire': ['Brake by wire'],
  'Brake bleeding': ['Bleeding brakes'],
  'Engine braking': ['Engine brake'],
  'Exhaust brake': ['Jake brake'],
  'Inboard brake': ['Inboard brakes'],
  'Brake fluid': ['Brake oil'],
  'Brake fade': ['Fade'],
  'Slip ratio': ['Wheel slip'],
};

export default {
  id: 'tech-braking-term',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a brake type, braking system, brake component or braking term used on road cars',
  explain: () => 'Wikipedia category "Vehicle braking technologies", minus fluids, companies, aircraft, trucks and non-brake items.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Vehicle braking technologies']);
    return toAnswers(titles, { exclude: EXCLUDE, rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
