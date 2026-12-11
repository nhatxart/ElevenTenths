// Drivers who set the fastest race lap in an F1 World Championship race at a circuit
// (Jolpica fastest/1; recorded from 2004 for the ranking field, so use circuits with a long
// run of post-2004 races). Counts are checked by the smoke test (8..600).
const CIRCUITS = [
  { id: 'monaco', name: 'Monaco' },
  { id: 'silverstone', name: 'Silverstone' },
  { id: 'monza', name: 'Monza' },
  { id: 'spa', name: 'Spa-Francorchamps' },
  { id: 'interlagos', name: 'Interlagos' },
  { id: 'suzuka', name: 'Suzuka' },
  { id: 'albert_park', name: 'Albert Park in Melbourne' },
  { id: 'catalunya', name: 'the Circuit de Barcelona-Catalunya' },
];
export default {
  id: 'f1-fastest-lap-at-circuit',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'deep',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who set the fastest race lap in an F1 Grand Prix at ${p.name}`,
  explain: (p) => `Drivers credited with the fastest lap (rank 1) in a World Championship race at ${p.name} (Jolpica).`,
  async resolve(p, src) {
    const mr = await src.jolpica(`circuits/${p.id}/fastest/1/drivers`);
    return (mr?.DriverTable?.Drivers ?? []).map((d) => ({
      answer: `${d.givenName} ${d.familyName}`.trim(),
      aliases: [d.familyName],
      wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined,
    }));
  },
};
