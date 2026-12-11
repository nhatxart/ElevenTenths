// Easy sibling: Monaco Grand Prix winners (39 verified live 2026-12-11).
export default {
  id: 'f1-monaco-winner',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a driver who has won the Monaco Grand Prix in the F1 World Championship',
  explain: () => 'Every driver with a World Championship win at Monaco (Jolpica F1 results).',
  async resolve(p, src) {
    const mr = await src.jolpica('circuits/monaco/results/1/drivers');
    return (mr?.DriverTable?.Drivers ?? []).map(d => ({
      answer: `${d.givenName} ${d.familyName}`.trim(),
      aliases: [d.familyName],
      wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined,
    }));
  },
};
