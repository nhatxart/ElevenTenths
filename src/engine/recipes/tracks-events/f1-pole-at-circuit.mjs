// Drivers who took pole position (grid 1 / qualifying P1) at a circuit (Jolpica).
// Qualifying data exists from 1994 onward in Jolpica's qualifying endpoint; the
// grid-based endpoint covers all years, so use grid/1.
const CIRCUITS = [
  { id: 'monaco', name: 'Monaco' },
  { id: 'silverstone', name: 'Silverstone' },
  { id: 'monza', name: 'Monza' },
  { id: 'spa', name: 'Spa-Francorchamps' },
  { id: 'interlagos', name: 'Interlagos' },
  { id: 'suzuka', name: 'Suzuka' },
  { id: 'villeneuve', name: 'Montreal (Circuit Gilles Villeneuve)' },
  { id: 'hungaroring', name: 'the Hungaroring' },
];
export default {
  id: 'f1-pole-at-circuit',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who started an F1 World Championship race from pole at ${p.name}`,
  explain: (p) => `Every driver listed on grid position 1 at ${p.name} (Jolpica F1 results).`,
  async resolve(p, src) {
    const mr = await src.jolpica(`circuits/${p.id}/grid/1/drivers`);
    return (mr?.DriverTable?.Drivers ?? []).map(d => ({
      answer: `${d.givenName} ${d.familyName}`.trim(),
      aliases: [d.familyName],
      wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined,
    }));
  },
};
