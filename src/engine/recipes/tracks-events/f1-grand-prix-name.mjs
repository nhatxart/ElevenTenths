// Names of Grands Prix that were rounds of the F1 World Championship (Jolpica races).
// The first 1000 races (1950-c.2019) plus the 2020-2025 calendars cover every race name.
export default {
  id: 'f1-grand-prix-name',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a Grand Prix that has been a round of the F1 World Championship',
  explain: () => 'Race names (e.g. Monaco Grand Prix) used by F1 World Championship rounds since 1950 (Jolpica).',
  async resolve(p, src) {
    const names = new Set();
    const add = (mr) => { for (const r of mr?.RaceTable?.Races ?? []) names.add(r.raceName); };
    add(await src.jolpica('races'));
    for (const y of [2020, 2021, 2022, 2023, 2024, 2025]) add(await src.jolpica(`${y}/races`));
    // Pre-WCh names with no Wikipedia page of the same title are filtered by the popularity step
    // (answers without pageviews simply rank as rare), so keep the raw names.
    return [...names].map((n) => ({
      answer: n,
      aliases: [n.replace(/ Grand Prix$/, ''), n.replace(/ Grand Prix$/, ' GP')],
      wiki: n,
    }));
  },
};
