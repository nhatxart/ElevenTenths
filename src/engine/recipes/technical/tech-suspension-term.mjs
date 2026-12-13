import { membersAll, toAnswers } from './_helpers.mjs';

// Category:Automotive suspension technologies (91 pages) includes companies, specific
// vehicle option codes and unrelated chassis pages; these are excluded explicitly.
export const EXCLUDE = new Set([
  'Arnott Air Suspension Products', 'Hendrickson Holdings', 'Ellenic Vehicle Research Ltd.', 'RPO ZR2', 'Corvette leaf spring',
  'Jaguar independent rear suspension', 'Toyota Active Control Suspension', 'Toyota Electronic Modulated Suspension',
  'Toyota Super Strut suspension', 'Kinetic Dynamic Suspension System', 'Speed Dependent Damping Control', 'Mercedes-Benz AIRMATIC',
  'Active Stabilizer Suspension System', 'Electronic Air Suspension', 'Rocker-bogie', 'Kégresse track', 'Tracta joint',
  'Spaceframe chassis', 'Speed wobble', 'Circle of forces', 'Friction Circle', 'Traction circle', 'Traction Circle',
  'Car suspension', 'Automotive suspension design process', 'Motorcycle suspension',
  // analysis, geometry and dynamics terms (not layouts, components or dampers)
  'Bundorf analysis', 'Slip angle', 'Ride quality', 'Body roll', 'Bump steer', 'Motion ratio', 'Sprung mass',
  'Equalising beam', 'Christie suspension', 'Twin-Traction Beam', 'Suspension keel', 'Lower tie bar',
]);
export const SHOCK_EXCLUDE = new Set([
  'André Hartford', 'Energy absorber (climbing)', 'Shock-mitigating suspension seats', 'Tuned mass damper',
  'Toyota Electronic Modulated Suspension', 'Toyota Super Strut suspension', 'Speed Dependent Damping Control',
]);
const RENAME = { 'Inerter (mechanical networks)': 'Inerter', 'Kingpin (automotive part)': 'Kingpin', 'Spindle (automobile)': 'Spindle' };
const ALIASES = {
  'Anti-roll bar': ['Sway bar', 'Stabilizer bar', 'Stabiliser bar', 'Anti-sway bar', 'ARB'],
  'MacPherson strut': ['MacPherson', 'Macpherson strut'],
  'Double wishbone suspension': ['Double wishbone', 'Wishbone suspension', 'Wishbones'],
  'Leaf spring': ['Leaf springs'],
  'Coil spring': ['Coil springs'],
  'Coilover': ['Coil over', 'Coilovers'],
  'Control arm': ['Wishbone', 'A-arm', 'A arm'],
  'Torsion bar suspension': ['Torsion bar'],
  // The Wikipedia article covers both layouts ("Pull-rod suspension and push-rod suspension").
  'Pull-rod suspension': ['Pullrod', 'Pull rod', 'Pull-rod', 'Pushrod', 'Push rod', 'Push-rod', 'Pushrod suspension', 'Push-rod suspension', 'Push rod suspension'],
  'Magnetorheological damper': ['MagneRide', 'Magnetic ride'],
  'Air suspension': ['Airmatic', 'Air ride'],
  'Multi-link suspension': ['Multilink', 'Multi-link'],
  'Twist-beam rear suspension': ['Twist beam', 'Torsion beam'],
  'Trailing-arm suspension': ['Trailing arm'],
  'Beam axle': ['Solid axle', 'Live axle'],
  'De Dion suspension': ['De Dion', 'De Dion axle'],
  'Active suspension': ['Active ride'],
  'Strut': ['Struts'],
  'Chapman strut': ['Chapman'],
  'Shock absorber': ['Damper', 'Dampers', 'Shock absorbers', 'Shocks', 'Shock'],
  'Telescopic shock absorber': ['Telescopic damper'],
  'Vane shock absorber': ['Vane damper'],
  'Panhard rod': ['Panhard bar', 'Track bar'],
  "Watt's linkage": ['Watts linkage'],
  'Swing axle': ['Swing axles'],
  'Weissach axle': ['Weissach'],
  'Hydrolastic': ['Hydragas'],
  'Hydropneumatic suspension': ['Hydropneumatic', 'Hydractive'],
};

export default {
  id: 'tech-suspension-term',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'deep',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a car suspension layout, component or damper',
  explain: () => 'Wikipedia categories "Automotive suspension technologies" and its "Shock absorbers" subcategory, minus companies, model-specific systems and non-suspension pages.',
  async resolve(p, src) {
    const [susp, shocks] = await membersAll(src, ['Automotive suspension technologies', 'Shock absorbers']);
    // Dampers: the 'Shock absorbers' subcategory (deny-list of non-dampers).
    const titles = new Set([...susp, ...shocks.filter((t) => !SHOCK_EXCLUDE.has(t))]);
    return toAnswers([...titles], { exclude: EXCLUDE, rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
