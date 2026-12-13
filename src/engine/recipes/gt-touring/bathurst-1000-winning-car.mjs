// Cars that won the Bathurst 500/1000 (Car column of the winners table, Mount
// Panorama years only). The table links generation pages ("Holden VK Commodore",
// "Ford XW Falcon", "Holden LJ Torana GTR XU-1"), and the matcher allows only
// 1-2 typos, so the family names players actually type ("Holden Torana",
// "Ford Falcon", "Nissan Skyline") are added here as explicit aliases.
//
// The answer keeps the generation code but moves any trim/spec tail into a
// parenthetical: "Holden LJ Torana (GTR XU-1)". The engine's auto-alias then
// takes the bare model ("Torana") as the last word instead of a trim fragment
// ("XU-1", "Hardtop", "Hatchback"), and the full title stays an alias.
import { tableRecipe } from './_helpers.mjs';

// Generation / chassis codes that sit between make and model: VK, XW, LJ, Mk.I.
const GEN = /^([A-Z]{2}|Mk\.?[IVX]+)$/;

// Nicknames and family names that cannot be derived from the title.
const EXTRA = {
  'Nissan Skyline R32': ['Nissan Skyline GT-R', 'Skyline GT-R', 'Nissan GT-R R32', 'R32 GT-R', 'Godzilla'],
  'Morris Cooper S': ['Mini Cooper S', 'Morris Mini Cooper S', 'Mini Cooper'],
  'BMW E36': ['BMW 3 Series', 'BMW 320i'],
  'Ford Falcon GTHO Phase III': ['Falcon GTHO', 'Ford Falcon GTHO'],
};

function shapeCar(title) {
  const paren = /\s*\([^)]*\)\s*$/.exec(title)?.[0] ?? '';
  const tokens = title.slice(0, title.length - paren.length).split(/\s+/).filter(Boolean);
  const aliases = new Set(EXTRA[title] ?? []);
  let answer = title;
  // Model word: the first token after the make that is not a generation code and
  // has lower-case letters ("Torana", "Falcon"); "BMW E36" / "Jaguar XJ-S" have none.
  const mi = tokens.findIndex((t, i) => i > 0 && !GEN.test(t) && /[a-z]/.test(t));
  if (mi > 0) {
    const make = tokens[0];
    const model = tokens[mi];
    const head = tokens.slice(0, mi + 1).join(' ');
    const tail = tokens.slice(mi + 1).join(' ');
    aliases.add(`${make} ${model}`);
    if (tail) {
      aliases.add(`${make} ${model} ${tail}`); // "Holden Torana GTR XU-1"
      aliases.add(`${model} ${tail}`); // "Sierra RS500"
      // Coded variants players say on their own: "Torana XU-1", "Torana A9X", "Monaro GTS350".
      for (const t of tokens.slice(mi + 1)) {
        if (t.length >= 3 && /\d/.test(t)) { aliases.add(`${model} ${t}`); aliases.add(`${make} ${model} ${t}`); }
      }
      // Only parenthesise a tail whose last word would become a stray auto-alias
      // (4+ characters); "Morris Cooper S" or "... Group A" stay as they are.
      if (tokens[tokens.length - 1].length >= 4 && !paren) {
        answer = `${head} (${tail})`;
        aliases.add(title);
      }
    }
  }
  aliases.delete(answer);
  return { answer, aliases: [...aliases] };
}

const base = tableRecipe({
  id: 'bathurst-1000-winning-car',
  series: 'Bathurst 1000',
  difficulty: 'deep',
  page: 'Bathurst 1000',
  header: /^Year \| Event name \| Driver/,
  col: 4,
  textFallback: true,
  skipSection: /Phillip Island/,
  prompt: () => 'Name a car model that won the Bathurst 500/1000 at Mount Panorama',
  explain: () => 'Car models in the Bathurst 500/1000 winners table (Mount Panorama years) on Wikipedia; family names such as "Holden Commodore" are accepted.',
  name: (t) => t,
});

export default {
  ...base,
  async resolve(p, src) {
    return (await base.resolve(p, src)).map((a) => {
      const s = shapeCar(a.answer);
      return { ...a, answer: s.answer, aliases: [...new Set([...a.aliases, ...s.aliases])] };
    });
  },
};
