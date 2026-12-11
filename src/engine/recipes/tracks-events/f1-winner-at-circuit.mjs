// Drivers who won a World Championship F1 race at a given circuit (Jolpica).
// Circuits verified live 2026-12-11 to have >= 10 distinct winners.
const CIRCUITS = [
  { id: 'monaco', name: 'the Circuit de Monaco', diff: 'easy' },
  { id: 'silverstone', name: 'Silverstone', diff: 'mid' },
  { id: 'monza', name: 'Monza', diff: 'mid' },
  { id: 'spa', name: 'Spa-Francorchamps', diff: 'mid' },
  { id: 'interlagos', name: 'Interlagos', diff: 'mid' },
  { id: 'albert_park', name: 'Albert Park', diff: 'mid' },
  { id: 'suzuka', name: 'Suzuka', diff: 'mid' },
  { id: 'villeneuve', name: 'the Circuit Gilles Villeneuve in Montreal', diff: 'mid' },
  { id: 'hungaroring', name: 'the Hungaroring', diff: 'mid' },
  { id: 'red_bull_ring', name: 'the Red Bull Ring / Osterreichring', diff: 'mid' },
  { id: 'catalunya', name: 'the Circuit de Barcelona-Catalunya', diff: 'mid' },
  { id: 'hockenheimring', name: 'Hockenheim', diff: 'mid' },
  { id: 'nurburgring', name: 'the Nurburgring', diff: 'mid' },
  { id: 'imola', name: 'Imola', diff: 'mid' },
  { id: 'zandvoort', name: 'Zandvoort', diff: 'mid' },
  { id: 'bahrain', name: 'the Bahrain International Circuit', diff: 'mid' },
  { id: 'rodriguez', name: 'the Autodromo Hermanos Rodriguez in Mexico City', diff: 'mid' },
];
export default {
  id: 'f1-winner-at-circuit',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => rng.pick(CIRCUITS),
  prompt: (p) => `Name a driver who won an F1 World Championship Grand Prix at ${p.name}`,
  explain: (p) => `Every driver with a World Championship race win at ${p.name} (Jolpica F1 results).`,
  async resolve(p, src) {
    const mr = await src.jolpica(`circuits/${p.id}/results/1/drivers`);
    return (mr?.DriverTable?.Drivers ?? []).map(d => ({
      answer: `${d.givenName} ${d.familyName}`.trim(),
      aliases: [d.familyName],
      wiki: d.url ? src.wiki.titleFromUrl(d.url) : undefined,
    }));
  },
};
