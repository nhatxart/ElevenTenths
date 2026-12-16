import { membersAll, toAnswers } from './_helpers.mjs';

const NUM = { twin: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fourteen: '14', sixteen: '16' };
// Only genuine layout/configuration pages (V, W, X, U, H, VR, flat, straight, radial, rotary...).
export const LAYOUT = /^((V|W|X|U|H|VR)(\d+)?|V-twin|(Flat|Straight)(-[a-z]+)?|Slant-\d+|Radial|Rotary|Opposed-piston|Single-cylinder) engine$/;
// "Rotary engine" is Wikipedia's rotating-cylinder (Gnome) page: a genuine piston layout, kept.
// The Wankel is not a piston engine: its page is not in these categories, the layout regex would
// not admit it, and no alias here mentions it, so "wankel" earns nothing.
export const EXCLUDE = new Set(['Hot vee turbocharged engine', 'Jenbacher J624', 'Inline engine (aeronautics)', 'Headless engine', 'Wankel engine']);
// Layout pages that sit only in "Category:Straight engines", which is not fetched (3-call budget).
// Without them "inline 3" fuzzy-matched Straight-four. Page titles only, not an answer key.
export const EXTRA_PAGES = ['Straight-twin engine', 'Straight-three engine'];
const EXTRA_ALIASES = {
  'Straight-twin engine': ['parallel twin', 'parallel-twin', 'inline two', 'straight two'],
  'Straight-three engine': ['inline triple', 'three-cylinder', 'triple'],
};

// Aliases for a layout page title. Never returns a bare one-letter alias.
export function aliasesFor(title) {
  const base = title.replace(/ engine$/, '');
  const out = new Set([base, base.replace(/-/g, ' ')]);
  const m = /^(Flat|Straight)-(\w+)$/.exec(base);
  if (m) {
    const w = m[2].toLowerCase();
    const n = NUM[w] ?? w;
    if (m[1] === 'Flat') {
      out.add(`flat ${n}`); out.add(`flat${n}`); out.add(`boxer ${w}`); out.add(`boxer ${n}`);
      if (w === 'twin') out.add('boxer twin');
    } else {
      out.add(`inline ${w}`); out.add(`inline-${n}`); out.add(`inline ${n}`); out.add(`straight ${n}`); out.add(`I${n}`);
    }
  }
  if (base === 'Flat') ['boxer', 'boxer engine'].forEach((x) => out.add(x));
  if (base === 'Straight') ['inline', 'inline engine'].forEach((x) => out.add(x));
  const v = /^V-?(\w+)$/.exec(base);
  if (v) { out.add(`V${v[1]}`); out.add(`V-${v[1]}`); out.add(`V ${v[1]}`); }
  if (base === 'Single-cylinder') { out.add('single cylinder'); }
  for (const x of EXTRA_ALIASES[title] ?? []) out.add(x);
  return [...out].filter((a) => a.replace(/[^A-Za-z0-9]/g, '').length >= 2 && a.toLowerCase() !== title.toLowerCase());
}

export default {
  id: 'tech-piston-engine-layout',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'easy',
  surnameAliases: false,
  params: () => ({}),
  prompt: () => 'Name a piston engine cylinder layout, such as a flat, V or straight arrangement',
  explain: () => 'Layout pages (V, W, X, U, H, flat, straight, radial, rotary (rotating-cylinder, not Wankel), single-cylinder...) from three Wikipedia engine-layout categories.',
  async resolve(p, src) {
    // Three category calls only.
    const seen = new Set();
    const lists = await membersAll(src, ['Piston engine configurations', 'V engines', 'Engines by cylinder layout']);
    for (const t of [...lists.flat(), ...EXTRA_PAGES]) seen.add(t);
    const answers = toAnswers([...seen], { exclude: EXCLUDE, keep: (t) => LAYOUT.test(t) });
    for (const a of answers) a.aliases = [...new Set([...a.aliases, ...aliasesFor(a.wiki)])];
    return answers;
  },
};
