import { titlesFrom, toAnswers } from './_helpers.mjs';

const NUM = { twin: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fourteen: '14', sixteen: '16' };
// Only genuine layout/configuration pages (V, W, X, U, H, VR, flat, straight, radial, rotary...).
const LAYOUT = /^(Flat|Straight|V|W|X|U|H|VR|Slant|Radial|Rotary|Opposed-piston)([- ]?[A-Za-z0-9]+)? engine$/;
const EXCLUDE = new Set(['Hot vee turbocharged engine', 'Jenbacher J624', 'Inline engine (aeronautics)']);

function aliasesFor(title) {
  const base = title.replace(/ engine$/, '');
  const out = new Set([base, base.replace(/-/g, ' ')]);
  const m = /^(Flat|Straight)-(\w+)$/.exec(base);
  if (m) {
    const n = NUM[m[2].toLowerCase()];
    const w = m[2].toLowerCase();
    if (m[1] === 'Flat') { out.add(`flat ${n ?? w}`); out.add(`flat${n ?? ''}`); out.add(`boxer ${w}`); out.add(`boxer ${n ?? w}`); if (w === 'twin') out.add('boxer'); }
    else { out.add(`inline ${w}`); out.add(`inline-${n ?? w}`); out.add(`inline ${n ?? w}`); out.add(`straight ${n ?? w}`); out.add(`I${n ?? ''}`); }
  }
  if (base === 'Flat') ['boxer', 'boxer engine', 'flat engine'].forEach((x) => out.add(x));
  if (base === 'Straight') ['inline', 'inline engine'].forEach((x) => out.add(x));
  const v = /^V-?(\w+)$/.exec(base);
  if (v) { out.add(`V${v[1]}`); out.add(`V-${v[1]}`); out.add(`V ${v[1]}`); }
  if (base === 'Rotary') { out.add('Wankel'); out.add('Wankel engine'); }
  out.delete('I');
  return [...out].filter((a) => a.toLowerCase() !== title.toLowerCase());
}

export default {
  id: 'tech-piston-engine-layout',
  group: 'technical',
  series: 'Engineering',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a piston engine cylinder layout, such as a flat, V or straight arrangement',
  explain: () => 'Layout pages (V, W, X, U, H, flat, straight, radial, rotary...) from the Wikipedia piston-engine categories.',
  async resolve(p, src) {
    const titles = await titlesFrom(src, ['V engines', 'Straight engines', 'Flat engines', 'Piston engine configurations']);
    const answers = toAnswers(titles, { exclude: EXCLUDE, keep: (t) => LAYOUT.test(t) });
    for (const a of answers) a.aliases = aliasesFor(a.wiki);
    return answers;
  },
};
