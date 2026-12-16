import { membersAll, toAnswers } from './_helpers.mjs';

// Sources: "Vehicle dynamics", "Automotive steering technologies" (steering hardware excluded) and
// handling-related pages from "Tires" (pattern filter). Coverage limit: yaw, centre of gravity,
// ESC and limited-slip differentials have no page in these categories and are not accepted.
export const EXCLUDE = new Set([
  'Vehicle dynamics', 'Steering', 'Car suspension', 'Automotive suspension design process', 'Center of pressure (fluid mechanics)',
  // steering hardware, companies and unrelated systems
  'Active steering', 'Bishop Cam steering box', 'Burman and Sons', 'Cross-drive steering transmission', 'Differential steering',
  'DIRAVI', 'Drag link', 'Drive by wire', 'Driver Steering Recommendation', 'Dual pivot steering geometry', 'Dual-axis steering',
  'HICAS', 'Hydrosteer', 'Idler arm', 'Charles Jeantaud', 'Kingpin (automotive part)', 'Marles steering gear',
  'Parallelogram steering linkage', 'Pitman arm', 'Power steering', 'Quadrasteer', 'Rack and pinion', 'Recirculating ball',
  'Steering box', 'Steering column', 'Steering knuckle', 'Steering linkage', 'Tank steering systems', 'Tolerance ring',
  'Bundorf analysis', 'Automotive aerodynamics', 'Electronic suspension', 'Downforce', 'Ground effect (cars)',
]);
// Known handling pages outside these categories (Body roll sits in the suspension category).
export const EXTRA_PAGES = ['Body roll'];
export const TIRE_RE = /^(Slip \(vehicle dynamics\)|Self aligning torque|Pneumatic trail|Tire load sensitivity|Contact patch|Circle of forces|Cornering force|Camber thrust)$/;
const RENAME = { 'Camber angle': 'Camber', 'Caster angle': 'Caster', 'Toe (automotive)': 'Toe', 'Circle of forces': 'Friction circle' };
const ALIASES = {
  'Understeer and oversteer': ['Oversteer', 'Understeer', 'Understeer/oversteer'],
  'Weight transfer': ['Load transfer', 'Weight shift'],
  'Traction control system': ['Traction control'],
  'Tire model': ['Pacejka', 'Magic formula'],
  'Wheel alignment': ['Alignment', 'Tracking'],
  'Automobile handling': ['Handling'],
  'Road-holding': ['Roadholding', 'Road holding', 'Grip', 'Mechanical grip', 'Tyre grip', 'Tire grip'],
  'Body roll': ['Chassis roll', 'Roll angle'],
  'Rolling resistance': ['Rolling friction'],
  'Scrub radius': ['Steering offset'],
  'Camber angle': ['Negative camber'],
  'Caster angle': ['Castor', 'Castor angle'],
  'Toe (automotive)': ['Toe in', 'Toe out', 'Toe-in', 'Toe-out', 'Toe angle'],
  'Circle of forces': ['Traction circle', 'Friction ellipse', 'Kamm circle'],
  'Slip angle': ['Slip angles'],
  'Slip (vehicle dynamics)': ['Slip ratio', 'Tire slip', 'Tyre slip'],
  'Cornering force': ['Cornering forces'],
  'Torque steer': ['Torque steering'],
  'Torque vectoring': ['Torque-vectoring'],
  'Ackermann steering geometry': ['Ackermann', 'Ackermann steering', 'Ackerman'],
  'Steering ratio': ['Steering gear ratio'],
  'Self aligning torque': ['Aligning torque', 'Self-aligning torque'],
};

export default {
  id: 'tech-vehicle-dynamics-concept',
  group: 'technical',
  series: 'Engineering',
  // deep (was mid): slip angle, caster, scrub radius, Ackermann... See the balance note in index.mjs.
  difficulty: 'deep',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a car handling, steering-geometry or tyre-grip concept',
  explain: () => 'Wikipedia categories "Vehicle dynamics", "Automotive steering technologies" (hardware excluded) and handling pages from "Tires".',
  async resolve(p, src) {
    const [dyn, steer, tires] = await membersAll(src, ['Vehicle dynamics', 'Automotive steering technologies', 'Tires']);
    const seen = new Set([...dyn, ...steer, ...tires.filter((t) => TIRE_RE.test(t)), ...EXTRA_PAGES]);
    return toAnswers([...seen], {
      exclude: EXCLUDE,
      rename: (t) => RENAME[t] ?? t,
      aliases: ALIASES,
    });
  },
};
