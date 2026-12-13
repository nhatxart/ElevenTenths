// Cars that took a driver to the WRC drivers' title: the "Car" column of the champions
// table in the "World Rally Championship" article (same page as rally-wrc-drivers-champion).
import { columnItems, carAliases } from './_helpers.mjs';

export default {
  id: 'rally-wrc-title-car',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => "Name a car model that a driver drove to the WRC drivers' title (1977 onwards)",
  explain: () => "Cars of the WRC drivers' champions since 1977 (FIA Cup for Drivers in 1977-78), from Wikipedia's champions table.",
  async resolve(p, src) {
    const items = await columnItems(src, 'World Rally Championship', /Championship for drivers/i, /^Car$/i, { min: 40 });
    const byKey = new Map();
    for (const it of items) {
      const key = it.title ?? it.text;
      const a = byKey.get(key) ?? { answer: (it.title ?? it.text).replace(/\s*\([^)]*\)\s*$/, ''), aliases: [], ...(it.title ? { wiki: it.title } : {}) };
      // The cell text names the exact version ("Mitsubishi Lancer Evolution IV").
      for (const n of [it.text, ...carAliases(it.text), ...carAliases(a.answer)]) if (n && n !== a.answer) a.aliases.push(n);
      a.aliases = [...new Set(a.aliases)];
      byKey.set(key, a);
    }
    return [...byKey.values()];
  },
};
