// Cars that took a driver to the WRC drivers' title: the "Car" column of the champions
// table in the "World Rally Championship" article (same page as rally-wrc-drivers-champion).
// Only the first car of each season counts (the one that won most of the title); a
// mid-season switch listed after it is left out.
import { columnItems, carAliases } from './_helpers.mjs';

// One answer per car family: evolutions of one model that the table links to different pages
// ("Lancia Delta HF Integrale" 1988-89 and "... Integrale 16V" 1989-91; Audi Quattro A1 / A2; "Peugeot 205 Turbo 16"
// and "... E2") would otherwise both answer to the family name and score twice. The family
// key drops an inner "HF" and trailing evolution tags; generations with their own code
// (Celica ST165 / ST185, Lancer Evolution III-VI) stay apart unless the table links one page.
const EVO_TAG = /^(16V|8V|E2|A1|A2|Evo|Evoluzione)$/i;
export function familyKey(name) {
  const t = String(name).split(/\s+/).filter((x, i, a) => !(i > 0 && i < a.length - 1 && /^HF$/i.test(x)));
  while (t.length > 2 && EVO_TAG.test(t[t.length - 1])) t.pop();
  return t.join(' ').toLowerCase();
}
export function mergeFamilies(answers) {
  const byFam = new Map();
  for (const a of answers) {
    const k = familyKey(a.answer);
    const prev = byFam.get(k);
    if (!prev) { byFam.set(k, { ...a, aliases: [...a.aliases] }); continue; }
    prev.aliases = [...new Set([...prev.aliases, a.answer, ...a.aliases])].filter((x) => x !== prev.answer);
  }
  return [...byFam.values()];
}

export default {
  id: 'rally-wrc-title-car',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => "Name a car model that a driver drove to the WRC drivers' title (1977 onwards)",
  explain: () => "Cars of the WRC drivers' champions since 1977 (FIA Cup for Drivers in 1977-78), from Wikipedia's champions table.",
  async resolve(p, src) {
    const items = await columnItems(src, 'World Rally Championship', /Championship for drivers/i, /^Car$/i, { min: 40, firstOnly: true });
    const byKey = new Map();
    for (const it of items) {
      const key = it.title ?? it.text;
      // A class-article title ("Lancia Delta Group A") or a link to a section of the road car
      // ("Fiat 131" for the 131 Abarth) shows the car's own name from the cell.
      const name = (it.title && (it.section || /\bGroup [A-Z]$/.test(it.title)) && it.text ? it.text : it.title ?? it.text);
      const a = byKey.get(key) ?? { answer: name.replace(/\s*\([^)]*\)\s*$/, ''), aliases: [], ...(it.title ? { wiki: it.title } : {}) };
      if (it.title && a.answer !== it.title) a.aliases.push(it.title);
      // The cell text names the exact version ("Mitsubishi Lancer Evolution IV").
      for (const n of [it.text, ...carAliases(it.text), ...carAliases(a.answer)]) if (n && n !== a.answer) a.aliases.push(n);
      a.aliases = [...new Set(a.aliases)];
      byKey.set(key, a);
    }
    return mergeFamilies([...byKey.values()]);
  },
};
