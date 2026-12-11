// Names of Grands Prix that were F1 World Championship rounds. Two calls, each caught
// separately so one failure degrades instead of failing the candidate:
//  1. Wikipedia `action=parse` links of "List of Formula One Grands Prix", whose tables link every
//     race ("1982 Detroit Grand Prix"); the year prefix is stripped and names deduplicated.
//  2. Jolpica calendar of the current year (catches events newer than the Wikipedia list).
// Verified live 2026-12-11: 56-57 names when Wikipedia answers (22 from Jolpica alone if it 429s).
// Caveat: the "Detroit Grand Prix" article is a disambiguation page (gem fact is poor). The Indianapolis 500 is excluded (it does not end in "Grand Prix").
const LIST = 'https://en.wikipedia.org/w/api.php?action=parse&page=List_of_Formula_One_Grands_Prix&prop=links&format=json&formatversion=2&origin=*';
// Links on the list page that are not WCh Grand Prix names (a team, a cancelled race, a pre-war race,
// and hyphenated redirects of names that also appear without the hyphen).
const NOT_GP = new Set(['Jordan Grand Prix', 'Vietnamese Grand Prix', 'African Grand Prix', 'Barcelona-Catalunya Grand Prix', 'Emilia-Romagna Grand Prix']);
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
      src.json(LIST).catch(() => null),
      src.jolpica(`${year}/races`).catch(() => null),
    ]);
    const names = new Set();
    const add = (n) => { if (/^[^\d][^:]* Grand Prix$/.test(n) && !/ in /.test(n) && !NOT_GP.has(n)) names.add(n); };
    for (const l of list?.parse?.links ?? []) {
      if (l.ns === 0 && l.exists !== false) add(l.title.replace(/^\d{4} /, ''));
    }
    for (const r of cur?.RaceTable?.Races ?? []) add(r.raceName);
    return [...names].map((name) => {
      const short = name.replace(/ Grand Prix$/, '');
      return { answer: name, aliases: [short, `${short} GP`], wiki: name };
    });
  },
};
