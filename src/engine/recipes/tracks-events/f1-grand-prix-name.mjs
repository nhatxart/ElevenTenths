// Names of Grands Prix that were F1 World Championship rounds. Two calls:
//  1. Wikipedia `action=parse` links of "List of Formula One Grands Prix", whose tables link every
//     race ("1982 Detroit Grand Prix"); the year prefix is stripped and names deduplicated.
//  2. Jolpica calendar of the current year (catches events newer than the Wikipedia list); caught.
// The Wikipedia call is NOT caught: without it the set would be a ~22-name subset that rejects
// valid names, so the candidate fails and the engine substitutes another recipe.
// Only race articles (links starting with a 4-digit year, plus ordinal-named one-offs such as
// "70th Anniversary Grand Prix") count, which excludes teams and
// cancelled races without a name list.
// Verified live 2026-12-11: about 55 names.
// Caveat: the "Detroit Grand Prix" article is a disambiguation page (gem fact is poor). The Indianapolis 500 is excluded (it does not end in "Grand Prix").
const LIST = 'https://en.wikipedia.org/w/api.php?action=parse&page=List_of_Formula_One_Grands_Prix&prop=links&format=json&formatversion=2&origin=*';
export default {
  id: 'f1-grand-prix-name',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a Grand Prix that has been a round of the F1 World Championship',
  explain: () => 'Grand Prix names (e.g. Monaco Grand Prix) used by F1 World Championship rounds since 1950 (Wikipedia list plus the current Jolpica calendar).',
  async resolve(p, src) {
    const year = new Date().getUTCFullYear();
    const [list, cur] = await Promise.all([
      src.json(LIST),
      src.jolpica(`${year}/races`).catch(() => null),
    ]);
    const names = new Set();
    const links = list?.parse?.links;
    if (!Array.isArray(links)) throw new Error('List of Formula One Grands Prix: no links');
    for (const l of links) {
      const m = /^(?:\d{4} )?((?:\d+(?:st|nd|rd|th) )?[^:\d][^:]* Grand Prix(?: West)?)$/.exec(l.title);
      if (m && !/^\d{4} /.test(l.title) && !/^\d+(st|nd|rd|th) /.test(l.title)) continue;
      if (l.ns === 0 && l.exists !== false && m && !/ in /.test(m[1])) names.add(m[1]);
    }
    for (const r of cur?.RaceTable?.Races ?? []) if (!/ in /.test(r.raceName)) names.add(r.raceName);
    return [...names].map((name) => {
      const short = name.replace(/ Grand Prix$/, '');
      return { answer: name, aliases: [short, `${short} GP`], wiki: name };
    });
  },
};
