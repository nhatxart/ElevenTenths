import { membersAll, toAnswers } from './_helpers.mjs';

// Wikipedia has no clean racing-aero category, so three motorsport categories are merged and
// filtered to aerodynamic pages by title pattern; the deny-list removes aero-adjacent noise.
export const AERO_RE = /aerodynamic|bargeboard|diffuser|downforce|drag reduction|ground effect|gurney|roof flap|spoiler|undertray|nolder|drafting|monkey seat|splitter|\bwing\b|venturi|vortex/i;
export const DENY = new Set(['Ground effect (aerodynamics)', 'Aerodynamics']);
const SOURCES = ['Motorsport terminology', 'Auto racing equipment', 'Formula One'];
const RENAME = { 'Spoiler (car)': 'Spoiler', 'Diffuser (automotive)': 'Diffuser', 'Bargeboard (aerodynamics)': 'Bargeboard', 'Drafting (aerodynamics)': 'Drafting', 'Ground effect (cars)': 'Ground effect' };
const ALIASES = {
  'Spoiler (car)': ['Wing', 'Rear wing', 'Front wing', 'Aerofoil', 'Car wing', 'Aero wing'],
  'Diffuser (automotive)': ['Rear diffuser', 'Blown diffuser', 'Double diffuser'],
  'Drag reduction system': ['DRS', 'Drag reduction'],
  'Gurney flap': ['Gurney', 'Gurney lip'],
  'Ground effect (cars)': ['Venturi tunnels', 'Venturi tunnel', 'Venturi', 'Ground-effect', 'Skirts', 'Sliding skirts', 'Side skirts'],
  'Bargeboard (aerodynamics)': ['Barge board', 'Bargeboards'],
  'Undertray': ['Floor', 'Underfloor', 'Flat bottom', 'Under tray'],
  'Downforce': ['Aero downforce', 'Aerodynamic downforce'],
  'Drafting (aerodynamics)': ['Slipstream', 'Slipstreaming', 'Tow'],
  'Roof flap': ['Roof flaps'],
  'Nolder': ['Nolder lip'],
  'Monkey seat': ['Monkey-seat'],
};

export default {
  id: 'tech-aero-device',
  group: 'technical',
  series: 'Engineering',
  // deep (was easy): keeps engineering prompts ahead of the constructor/engine lists at every
  // difficulty; the set is small (about 12 pages), so it plays hard anyway.
  difficulty: 'deep',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name an aerodynamic device, feature or concept used on racing cars',
  explain: () => 'Aero pages from Wikipedia categories "Motorsport terminology", "Auto racing equipment" and "Formula One", filtered by title.',
  async resolve(p, src) {
    const lists = await membersAll(src, SOURCES);
    const seen = new Set(lists.flat().filter((t) => !DENY.has(t) && AERO_RE.test(t)));
    return toAnswers([...seen], { rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
