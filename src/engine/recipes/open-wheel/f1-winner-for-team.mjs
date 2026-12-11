// Reference recipe: drivers who won a World Championship Grand Prix for a constructor.
// Jolpica splits some 1950s-60s teams by engine (Lotus-Climax, Brabham-Repco, ...);
// those ids are merged into one team. Each team below was verified live on 2026-12-11
// to have at least 8 distinct winners (Ferrari 40, McLaren 22, Williams 16, Lotus 12,
// Brabham 9). Other constructors have fewer than 8 and are left out.
const TEAMS = [
  { name: 'Ferrari', ids: ['ferrari'] },
  { name: 'McLaren', ids: ['mclaren', 'mclaren-ford'] },
  { name: 'Williams', ids: ['williams'] },
  { name: 'Lotus', ids: ['team_lotus', 'lotus-climax', 'lotus-ford', 'lotus-brm'] },
  { name: 'Brabham', ids: ['brabham', 'brabham-repco', 'brabham-climax', 'brabham-ford'] },
];

export default {
  id: 'f1-winner-for-team',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'easy',
  params: (rng) => rng.pick(TEAMS),
  prompt: (p) => `Name a driver who won an F1 Grand Prix for ${p.name}`,
  explain: (p) => `Every driver credited with a World Championship race win for ${p.name} (Jolpica F1 results).`,
  async resolve(p, src) {
    const out = [];
    // Sequential: Jolpica rate-limits bursts.
    for (const id of p.ids) {
      const mr = await src.jolpica(`constructors/${id}/results/1/drivers`);
      for (const d of mr?.DriverTable?.Drivers ?? []) {
        const answer = `${d.givenName} ${d.familyName}`.trim();
        out.push({ answer, aliases: [d.familyName], wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined });
      }
    }
    return out;
  },
};
