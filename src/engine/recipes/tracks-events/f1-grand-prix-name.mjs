// Names of Grands Prix that were F1 World Championship rounds. Three calls: one Wikidata query
// (instances of "Formula One event", ~38 historic and current GPs) plus the Jolpica calendars of
// the previous and current year (picks up newer events such as Qatar, Miami, Saudi Arabia,
// Las Vegas, Madrid). Names are filtered to "<Name> Grand Prix"; the Indianapolis 500 is dropped.
// Caveat: the Wikidata class is incomplete for old events (e.g. no Emilia Romagna or 70th
// Anniversary), so the set is a large subset of all Grand Prix names, all of them correct.
export default {
  id: 'f1-grand-prix-name',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a Grand Prix that has been a round of the F1 World Championship',
  explain: () => 'Grand Prix names (e.g. Monaco Grand Prix) used by F1 World Championship rounds (Wikidata plus recent Jolpica calendars).',
  async resolve(p, src) {
    const year = new Date().getUTCFullYear();
    const [rows, cur, prev] = await Promise.all([
      src.sparql(`SELECT ?itemLabel ?article ?sitelinks WHERE {
  ?item wdt:P31 wd:Q108886259 ; wikibase:sitelinks ?sitelinks .
  ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
} LIMIT 200`),
      src.jolpica(`${year}/races`).catch(() => null),
      src.jolpica(`${year - 1}/races`).catch(() => null),
    ]);
    const out = new Map();
    const add = (name, sitelinks) => {
      if (!/^[^\d]+ Grand Prix$/.test(name) || / in /.test(name) || out.has(name)) return;
      const short = name.replace(/ Grand Prix$/, '');
      out.set(name, { answer: name, aliases: [short, `${short} GP`], wiki: name, sitelinks });
    };
    for (const b of rows) add(b.itemLabel.value, Number(b.sitelinks.value));
    for (const mr of [cur, prev]) for (const r of mr?.RaceTable?.Races ?? []) add(r.raceName);
    return [...out.values()];
  },
};
