import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Automotive suspension technologies (91 pages) includes companies, specific
// vehicle option codes and unrelated chassis pages; these are excluded explicitly.
const EXCLUDE = new Set([
  'Arnott Air Suspension Products', 'Hendrickson Holdings', 'Ellenic Vehicle Research Ltd.', 'RPO ZR2', 'Corvette leaf spring',
  'Jaguar independent rear suspension', 'Toyota Active Control Suspension', 'Toyota Electronic Modulated Suspension',
  'Toyota Super Strut suspension', 'Kinetic Dynamic Suspension System', 'Speed Dependent Damping Control', 'Mercedes-Benz AIRMATIC',
  'Active Stabilizer Suspension System', 'Electronic Air Suspension', 'Rocker-bogie', 'Kégresse track', 'Tracta joint',
  'Spaceframe chassis', 'Speed wobble', 'Circle of forces', 'Friction Circle', 'Traction circle', 'Traction Circle',
  'Equalising beam', 'Christie suspension', 'Twin-Traction Beam', 'Suspension keel', 'Lower tie bar', 'Chapman strut',
]);
const RENAME = { 'Car suspension': 'Suspension', 'Inerter (mechanical networks)': 'Inerter', 'Kingpin (automotive part)': 'Kingpin', 'Spindle (automobile)': 'Spindle' };
const ALIASES = {
  'Anti-roll bar': ['Sway bar', 'Stabilizer bar', 'Stabiliser bar', 'Anti-sway bar', 'ARB'],
  'MacPherson strut': ['MacPherson', 'Macpherson strut'],
  'Double wishbone suspension': ['Double wishbone', 'Wishbone suspension', 'Wishbones'],
  'Leaf spring': ['Leaf springs'],
  'Coil spring': ['Coil springs', 'Spring'],
  'Coilover': ['Coil over', 'Coilovers'],
  'Control arm': ['Wishbone', 'A-arm', 'A arm'],
  'Torsion bar suspension': ['Torsion bar'],
  'Pull-rod suspension': ['Pullrod', 'Pull rod', 'Pull-rod'],
  'Magnetorheological damper': ['MagneRide', 'Magnetic ride'],
  'Air suspension': ['Airmatic', 'Air ride'],
  'Multi-link suspension': ['Multilink', 'Multi-link'],
  'Twist-beam rear suspension': ['Twist beam', 'Torsion beam'],
  'Trailing-arm suspension': ['Trailing arm'],
  'Beam axle': ['Solid axle', 'Live axle'],
  'De Dion suspension': ['De Dion', 'De Dion axle'],
  'Active suspension': ['Active ride'],
  'Body roll': ['Roll'],
  'Strut': ['Struts'],
  'Panhard rod': ['Panhard bar', 'Track bar'],
  "Watt's linkage": ['Watts linkage'],
  'Swing axle': ['Swing axles'],
  'Weissach axle': ['Weissach'],
  'Hydrolastic': ['Hydragas'],
  'Hydropneumatic suspension': ['Hydropneumatic', 'Hydractive'],
  'Motion ratio': ['Installation ratio'],
  'Sprung mass': ['Sprung weight', 'Unsprung mass'],
  'Bump steer': ['Bumpsteer'],
  'Slip angle': ['Slip angles'],
};

export default {
  id: 'tech-suspension-term',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name a car suspension design, component or suspension-geometry term',
  explain: () => 'Wikipedia category "Automotive suspension technologies", minus companies, model-specific systems and non-suspension pages.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Automotive suspension technologies']);
    return toAnswers(titles, { exclude: EXCLUDE, rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
