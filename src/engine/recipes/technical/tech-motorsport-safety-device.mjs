import { titlesFrom, toAnswers } from './_helpers.mjs';

// Category:Safety in auto racing also holds disasters, pace-car lists and series pages;
// only genuine safety devices/systems are kept (allow-list applied to category members).
const KEEP = new Set([
  'Halo (safety device)', 'HANS device', 'Hutchens device', 'Racing helmet', 'Racing suit', 'SAFER barrier',
  'Safety car', 'Virtual safety car', 'Tyre wall', 'Balaclava (auto racing)',
]);
const ALIASES = {
  'Halo (safety device)': ['Halo', 'F1 halo'],
  'HANS device': ['HANS', 'Head and neck support', 'Head and neck restraint'],
  'Hutchens device': ['Hutchens', 'Hutchens neck collar'],
  'Racing helmet': ['Helmet', 'Crash helmet'],
  'Racing suit': ['Race suit', 'Fire suit', 'Racing overalls'],
  'SAFER barrier': ['SAFER', 'Steel and Foam Energy Reduction barrier', 'Soft wall'],
  'Safety car': ['Pace car'],
  'Virtual safety car': ['VSC'],
  'Tyre wall': ['Tire wall', 'Tyre barrier', 'Tire barrier'],
  'Balaclava (auto racing)': ['Balaclava', 'Fireproof balaclava'],
};
const RENAME = { 'Halo (safety device)': 'Halo', 'Balaclava (auto racing)': 'Balaclava' };

export default {
  id: 'tech-motorsport-safety-device',
  group: 'technical',
  series: 'Motorsport',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a safety device or system used in motorsport',
  explain: () => 'Safety devices from the Wikipedia category "Safety in auto racing" (allow-listed; disasters and series pages excluded).',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['Safety in auto racing']);
    return toAnswers(titles, { keep: (t) => KEEP.has(t), rename: (t) => RENAME[t] ?? t, aliases: ALIASES });
  },
};
