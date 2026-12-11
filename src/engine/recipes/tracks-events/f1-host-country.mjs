// Countries that hosted a World Championship F1 Grand Prix (Jolpica circuits, ~34; one call).
const WIKI = { UK: 'United Kingdom', USA: 'United States', UAE: 'United Arab Emirates', Korea: 'South Korea' };
const ALIAS = { Netherlands: ['Holland'], UK: ['Britain', 'Great Britain', 'England', 'UK'], USA: ['USA', 'America', 'US'], UAE: ['UAE', 'Abu Dhabi'], Korea: ['Korea'] };
export default {
  id: 'f1-host-country',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  params: () => ({}),
  prompt: () => 'Name a country that has hosted an F1 World Championship Grand Prix',
  explain: () => 'Countries of every circuit used in the F1 World Championship since 1950 (Jolpica).',
  async resolve(p, src) {
    const mr = await src.jolpica('circuits');
    const seen = new Map();
    for (const c of mr?.CircuitTable?.Circuits ?? []) {
      const k = c.Location?.country;
      if (!k || seen.has(k)) continue;
      const name = WIKI[k] ?? k;
      seen.set(k, { answer: name, aliases: ALIAS[k] ?? [], wiki: name });
    }
    return [...seen.values()];
  },
};
