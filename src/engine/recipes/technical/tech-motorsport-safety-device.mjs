import { membersAll, toAnswers } from './_helpers.mjs';

// Live sources (Wikipedia categories), each filtered:
//  - "Safety in auto racing": everything except the deny-list of non-devices.
//  - "Auto racing equipment" / "Motorsport terminology" / "Vehicle safety technologies":
//    only titles matching a safety-equipment pattern.
export const DENY = new Set([
  'Indianapolis 500 pace cars', '1955 Le Mans disaster', 'Safety in Formula One', 'Safety in NASCAR', 'Zero car',
]);
export const EQUIP_RE = /helmet|suit$|balaclava|glove|shoes|harness|barrier|hans device|hutchens|run-off|roll cage|\bflags?\b|extinguish|safety car|halo/i;
const SOURCES = [
  { cat: 'Safety in auto racing', keep: () => true },
  { cat: 'Auto racing equipment', keep: (t) => EQUIP_RE.test(t) },
  { cat: 'Motorsport terminology', keep: (t) => EQUIP_RE.test(t) },
  { cat: 'Vehicle safety technologies', keep: (t) => /roll cage|five-point|harness|fire extinguish/i.test(t) },
];
const RENAME = { 'Halo (safety device)': 'Halo', 'Balaclava (auto racing)': 'Balaclava', 'Driving glove': 'Racing gloves' };
const ALIASES = {
  'Halo (safety device)': ['Halo', 'F1 halo', 'Cockpit protection'],
  'HANS device': ['HANS', 'Head and neck support', 'Head and neck restraint'],
  'Hutchens device': ['Hutchens', 'Hutchens neck collar'],
  'Racing helmet': ['Helmet', 'Crash helmet'],
  'Racing suit': ['Race suit', 'Fire suit', 'Racing overalls', 'Fireproof suit'],
  'SAFER barrier': ['SAFER', 'Steel and Foam Energy Reduction barrier', 'Soft wall'],
  'Safety car': ['Pace car'],
  'Virtual safety car': ['VSC'],
  'Tyre wall': ['Tyre barrier', 'Tyre barriers'],
  'Balaclava (auto racing)': ['Balaclava', 'Fireproof balaclava'],
  'Driving glove': ['Racing gloves', 'Racing glove', 'Gloves'],
  'Racing shoes': ['Racing boots', 'Driving shoes'],
  'Five-point harness': ['Harness', 'Racing harness', 'Safety harness', 'Five point harness', '5-point harness', 'Seat belt harness'],
  'Run-off area': ['Runoff', 'Run off area', 'Gravel trap', 'Gravel bed', 'Escape road'],
  'Roll cage': ['Roll bar', 'Rollcage', 'Roll hoop'],
  'Racing flags': ['Flags', 'Flag system', 'Marshal flags', 'Safety flags'],
  'Code 60 flag': ['Code 60'],
};

export default {
  id: 'tech-motorsport-safety-device',
  group: 'technical',
  series: 'Motorsport',
  difficulty: 'easy',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a safety device, protective equipment item or track safety feature used in motorsport',
  explain: () => 'Wikipedia categories "Safety in auto racing", "Auto racing equipment", "Motorsport terminology" and "Vehicle safety technologies", filtered to safety items.',
  async resolve(p, src) {
    // Four categories fetched in parallel through the per-host throttle (no sequential chain).
    const lists = await membersAll(src, SOURCES.map((s) => s.cat));
    const seen = new Set();
    SOURCES.forEach((s, i) => { for (const t of lists[i]) if (!DENY.has(t) && s.keep(t)) seen.add(t); });
    return toAnswers([...seen], { rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
