import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Vehicle dynamics (20 pages). Excluded: the category's own parent page and
// generic physics/steering pages that are not handling or aero concepts.
const EXCLUDE = new Set(['Vehicle dynamics', 'Center of pressure (fluid mechanics)', 'Steering']);
const RENAME = { 'Understeer and oversteer': 'Understeer and oversteer', 'Car suspension': 'Suspension' };
const ALIASES = {
  'Understeer and oversteer': ['Oversteer', 'Understeer', 'Understeer/oversteer'],
  'Ground effect (cars)': ['Ground effect'],
  'Weight transfer': ['Load transfer', 'Weight shift'],
  'Traction control system': ['Traction control'],
  'Tire model': ['Tyre model', 'Pacejka'],
  'Wheel alignment': ['Alignment', 'Camber', 'Toe'],
  'Automotive aerodynamics': ['Aerodynamics', 'Aero', 'Car aerodynamics'],
  'Automobile handling': ['Handling'],
  'Automotive suspension design process': ['Suspension design'],
  'Electronic suspension': ['Active suspension'],
  'Road-holding': ['Roadholding', 'Grip'],
  'Rolling resistance': ['Rolling friction'],
  'Scrub radius': ['Steering offset'],
  'Downforce': ['Aerodynamic downforce'],
};

export default {
  id: 'tech-vehicle-dynamics-concept',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a car handling or vehicle dynamics concept (grip, balance, aero, geometry)',
  explain: () => 'Pages in Wikipedia category "Vehicle dynamics", minus the parent page and generic physics/steering pages.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Vehicle dynamics']);
    return toAnswers(titles, { exclude: EXCLUDE, rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
