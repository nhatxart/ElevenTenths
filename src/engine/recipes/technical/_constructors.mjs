// Jolpica constructor tables -> RawAnswers, plus a shared season-recipe factory.

export const decodeEntities = (s) => String(s ?? '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// constructorId -> Wikipedia title, where Jolpica's URL is a disambiguation or the wrong page
// (Toyota Racing, Surtees, MasterCard Lola). Metadata only: no answers are stored.
export const WIKI_OVERRIDE = {
  toyota: 'Toyota in Formula One',
  surtees: 'Surtees Racing Organisation',
  lola: 'Lola Cars',
};
// constructorId -> extra aliases players type.
export const EXTRA_ALIASES = {
  alfa: ['Alfa'], red_bull: ['Red Bull Racing'], ferrari: ['Scuderia Ferrari'], mercedes: ['Mercedes-Benz', 'Mercedes AMG'],
  force_india: ['Racing Point Force India'], rb: ['Racing Bulls', 'VCARB'], toro_rosso: ['Scuderia Toro Rosso'],
  alphatauri: ['Scuderia AlphaTauri'], williams: ['Williams Racing'], sauber: ['Alfa Romeo Sauber'],
  // Short names for entrant-style Jolpica names ("Team Lotus" 1958-1994, "Embassy Hill" 1975...).
  team_lotus: ['Lotus'], hill: ['Hill'], super_aguri: ['Aguri'], bmw_sauber: ['Sauber'],
};

const stripTeam = (n) => n.replace(/\s+F1(\s+Team)?$/i, '').trim();

// Name variants for one Jolpica constructor name.
export function nameAliases(name) {
  const out = new Set();
  const short = stripTeam(name);
  // At least 3 characters: "RB F1 Team" must not yield the 2-letter alias "RB" ("Racing Bulls"/"VCARB" come from EXTRA_ALIASES).
  if (short !== name && short.replace(/[^A-Za-z0-9]/g, '').length >= 3) out.add(short);
  const dash = /^(.{4,}?)-.+$/.exec(name);
  if (dash) out.add(dash[1].trim());
  return [...out];
}

// Merge rows sharing a Wikipedia page (Cooper-Climax + Cooper-Ford -> Cooper).
export function buildAnswers(rows) {
  const byWiki = new Map();
  const out = [];
  for (const r of rows) {
    const key = r.wiki ?? `#${r.name}`;
    if (r.wiki && byWiki.has(key)) { byWiki.get(key).push(r); continue; }
    const grp = [r];
    if (r.wiki) byWiki.set(key, grp);
    out.push(grp);
  }
  return out.map((grp) => {
    const names = grp.map((g) => g.name);
    const aliases = new Set(grp.flatMap((g) => [...nameAliases(g.name), ...(EXTRA_ALIASES[g.id] ?? [])]));
    // Display name: the shared prefix of every merged name ("Lotus-Climax" + "Lotus-BRM" -> "Lotus"),
    // else the row whose constructorId has no hyphen (the team itself, "Team Lotus", rather than
    // an engine-suffixed entry such as "Lotus-Borgward"), else the first row.
    let answer = (grp.find((g) => !g.id?.includes('-')) ?? grp[0]).name;
    if (grp.length > 1) {
      const pre = nameAliases(names[0]).find((a) => names.every((n) => n.startsWith(a)));
      if (pre) answer = pre;
      for (const n of names) aliases.add(n);
    }
    aliases.delete(answer);
    return { answer, aliases: [...aliases], wiki: grp[0].wiki };
  });
}

export async function constructorAnswers(src, path) {
  const mr = await src.jolpica(path);
  const rows = (mr?.ConstructorTable?.Constructors ?? []).map((c) => ({
    id: c.constructorId,
    name: decodeEntities(c.name),
    wiki: WIKI_OVERRIDE[c.constructorId] ?? (c.url ? src.wiki.titleFromUrl(c.url) : undefined),
  }));
  return buildAnswers(rows);
}

// Season recipe factory shared by the modern (mid) and classic (deep) recipes.
export function seasonRecipe({ id, difficulty, years }) {
  return {
    id, group: 'technical', series: 'F1', difficulty, surnameAliases: false,
    params: (rng) => ({ year: rng.pick(years) }),
    prompt: (p) => `Name a constructor that entered the ${p.year} Formula One World Championship${p.year <= 1960 ? ' (incl. Indy 500)' : ''}`,
    explain: (p) => `Constructors listed for the ${p.year} F1 season (Jolpica)${p.year <= 1960 ? ', including Indianapolis 500 entries, which counted towards the 1950-60 World Championship' : ''}.`,
    resolve: (p, src) => constructorAnswers(src, `${p.year}/constructors`),
  };
}
