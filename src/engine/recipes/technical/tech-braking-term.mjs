import { membersAll, toAnswers } from './_helpers.mjs';

// Sources: "Vehicle braking technologies" (noisy: fluids, companies, aircraft, trucks, non-brakes),
// "Brakes" (components), "Dynamic braking" (regenerative only), "Driving techniques" (*braking)
// and "Motorsport terminology" (brake balance). Road-car filter: heavy-vehicle brakes
// (air brake, exhaust brake, jake brake, retarder) are consistently excluded.
export const EXCLUDE = new Set([
  'Active rollover protection', 'Bicycle brake', 'Brake (roller coaster)', 'Brake cleaner', 'DOT 3', 'DOT 4', 'DOT 5', 'DOT 5.1',
  'Drive by wire', 'Engineered materials arrestor system', 'Ford TowCommand', 'Jacobs Vehicle Systems', 'LHM (hydraulic fluid)',
  'LHS (hydraulic fluid)', 'List of aircraft braking systems', 'Maxaret', 'Motorcycle Stability Control', 'Parking pawl',
  'Retarder (mechanical engineering)', 'Runaway truck ramp', 'Trailer brake controller', 'Transmission brake',
  'WABCO Vehicle Control Systems', 'WVA number', 'Compression release engine brake', 'Air brake (road vehicle)', 'Exhaust brake',
  'Electronically controlled brake', 'Brake fluid pressure sensor', 'Ausco Lambert disc brake',
]);
// "Brakes" members kept: components only (the rest are companies, railway or industrial brakes).
export const BRAKES_KEEP = /^(Brake force|Wheel cylinder)$/;
export const DYNAMIC_KEEP = /^Regenerative braking$/;
export const DRIVING_KEEP = /braking$/i;
export const MOTORSPORT_KEEP = /^Brake balance$/;
const RENAME = { 'Brake balance': 'Brake bias', 'Regenerative braking': 'Regenerative brake' };
const ALIASES = {
  'Anti-lock braking system': ['ABS', 'Anti-lock brakes', 'Antilock brakes'],
  'Electronic brakeforce distribution': ['EBD', 'Electronic brake force distribution'],
  'Emergency brake assist': ['Brake assist', 'BAS'],
  'Disc brake': ['Disc brakes', 'Brake disc', 'Brake disk', 'Disk brake', 'Caliper', 'Brake caliper', 'Brake rotor', 'Rotor'],
  'Drum brake': ['Drum brakes'],
  'Brake': ['Brakes'],
  'Brake pad': ['Brake pads'],
  'Brake shoe': ['Brake shoes'],
  'Brake lining': ['Brake linings'],
  'Parking brake': ['Handbrake', 'Hand brake', 'Emergency brake', 'E-brake'],
  'Power brakes': ['Power brake', 'Servo brake'],
  'Vacuum servo': ['Brake servo', 'Brake booster', 'Brake servo booster'],
  'Brake-by-wire': ['Brake by wire'],
  'Brake bleeding': ['Bleeding brakes'],
  'Engine braking': ['Engine brake'],
  'Inboard brake': ['Inboard brakes'],
  'Brake balance': ['Brake balance', 'Brake bias'],
  'Regenerative braking': ['Regenerative brakes', 'Regen braking', 'Regen', 'Energy recovery braking'],
  'Slip ratio': ['Wheel slip'],
  'Hydraulic brake': ['Hydraulic brakes', 'Brake hydraulics', 'Master cylinder'],
  'Wheel cylinder': ['Slave cylinder'],
  'Trail braking': ['Trail brake'],
  'Threshold braking': ['Threshold brake'],
  'Left-foot braking': ['Left foot braking', 'Left-foot brake'],
  'Cadence braking': ['Pumping the brakes'],
  'Braking distance': ['Stopping distance'],
};

export default {
  id: 'tech-braking-term',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'mid',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a car brake type, brake system, brake component or braking technique',
  explain: () => 'Wikipedia categories on vehicle braking, filtered (no fluids, companies, heavy-vehicle or non-brake pages).',
  async resolve(p, src) {
    // Five categories fetched in parallel through the per-host throttle (no sequential chain).
    const sources = [
      ['Vehicle braking technologies', () => true],
      ['Brakes', (t) => BRAKES_KEEP.test(t)],
      ['Dynamic braking', (t) => DYNAMIC_KEEP.test(t)],
      ['Driving techniques', (t) => DRIVING_KEEP.test(t)],
      ['Motorsport terminology', (t) => MOTORSPORT_KEEP.test(t)],
    ];
    const lists = await membersAll(src, sources.map(([cat]) => cat));
    const seen = new Set();
    sources.forEach(([, keep], i) => { for (const t of lists[i]) if (!EXCLUDE.has(t) && keep(t)) seen.add(t); });
    return toAnswers([...seen], { rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
