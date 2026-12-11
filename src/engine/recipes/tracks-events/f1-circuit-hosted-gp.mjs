// Circuits that hosted a World Championship F1 Grand Prix (Jolpica circuits, 78 verified).
export default {
  id: 'f1-circuit-hosted-gp',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a circuit that has hosted an F1 World Championship Grand Prix',
  explain: () => 'Every circuit used for a round of the F1 World Championship since 1950 (Jolpica).',
  async resolve(p, src) {
    const mr = await src.jolpica('circuits');
    return (mr?.CircuitTable?.Circuits ?? []).map(c => ({
      answer: c.circuitName,
      aliases: [c.Location?.locality].filter(Boolean),
      wiki: c.url ? src.wiki.titleFromUrl(c.url) : undefined,
    }));
  },
};
