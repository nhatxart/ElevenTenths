// Countries that hosted a World Championship F1 Grand Prix (Jolpica circuits, ~34; one call).
// Popularity and the gem fact come from the country's Grand Prix article, not the country page:
// country pageviews track general fame (beta 2026-12: India yellow, Bahrain the gem, Monaco and
// Austria purple). GP_WIKI is a normalisation map from Jolpica's country to the article of its
// main World Championship Grand Prix; a new host country missing from it falls back to the
// country page until it is added.
const WIKI = { UK: 'United Kingdom', USA: 'United States', UAE: 'United Arab Emirates', Korea: 'South Korea' };
const ALIAS = { Netherlands: ['Holland'], UK: ['Britain', 'Great Britain', 'England', 'UK'], USA: ['USA', 'America', 'US'], UAE: ['UAE', 'Abu Dhabi'], Korea: ['Korea'] };
const GP_WIKI = {
  Argentina: 'Argentine Grand Prix', Australia: 'Australian Grand Prix', Austria: 'Austrian Grand Prix',
  Azerbaijan: 'Azerbaijan Grand Prix', Bahrain: 'Bahrain Grand Prix', Belgium: 'Belgian Grand Prix',
  Brazil: 'Brazilian Grand Prix', Canada: 'Canadian Grand Prix', China: 'Chinese Grand Prix',
  France: 'French Grand Prix', Germany: 'German Grand Prix', Hungary: 'Hungarian Grand Prix',
  India: 'Indian Grand Prix', Italy: 'Italian Grand Prix', Japan: 'Japanese Grand Prix',
  Korea: 'Korean Grand Prix', Malaysia: 'Malaysian Grand Prix', Mexico: 'Mexican Grand Prix',
  Monaco: 'Monaco Grand Prix', Morocco: 'Moroccan Grand Prix', Netherlands: 'Dutch Grand Prix',
  Portugal: 'Portuguese Grand Prix', Qatar: 'Qatar Grand Prix', Russia: 'Russian Grand Prix',
  'Saudi Arabia': 'Saudi Arabian Grand Prix', Singapore: 'Singapore Grand Prix', 'South Africa': 'South African Grand Prix',
  Spain: 'Spanish Grand Prix', Sweden: 'Swedish Grand Prix', Switzerland: 'Swiss Grand Prix',
  Turkey: 'Turkish Grand Prix', UAE: 'Abu Dhabi Grand Prix', UK: 'British Grand Prix', USA: 'United States Grand Prix',
};
export default {
  id: 'f1-host-country',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'easy',
  // No last-word aliases: "Kingdom", "States", "Africa" and "Emirates" are not country names.
  surnameAliases: false,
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
      seen.set(k, { answer: name, aliases: ALIAS[k] ?? [], wiki: GP_WIKI[k] ?? name });
    }
    return [...seen.values()];
  },
};
