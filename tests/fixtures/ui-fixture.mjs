// Dev-only offline fixture for the browser UI (`?fixture=1`) and scripts/ui-check.mjs.
// A small fake recipe registry with fixed answer lists and popularity numbers, plus a
// fake `src` whose Wikipedia calls return fixed pageviews and summaries. No network.
// Answer lists are fixed test data, not a production answer key.

const R = (id, group, series, difficulty, prompt, rows, facts) => ({ id, group, series, difficulty, prompt, rows, facts });

// rows: [answer, popularity, aliases?]
const DATA = [
  R('fx-f1-champions', 'open-wheel', 'F1', 'easy', "Name a Formula One World Drivers' Champion", [
    ['Lewis Hamilton', 98000], ['Michael Schumacher', 91000], ['Max Verstappen', 88000, ['Mad Max']], ['Ayrton Senna', 76000],
    ['Sebastian Vettel', 52000], ['Fernando Alonso', 50000], ['Kimi Räikkönen', 41000, ['Kimi', 'Iceman']], ['Alain Prost', 30000],
    ['Niki Lauda', 29000], ['Jenson Button', 21000], ['Nico Rosberg', 20000], ['Mika Häkkinen', 15000],
    ['Jody Scheckter', 6000], ['Phil Hill', 4200], ['Mike Hawthorn', 3900], ['Denny Hulme', 2100],
  ], { 'Denny Hulme': 'Denis Clive Hulme was a New Zealand racing driver who won the 1967 Formula One World Drivers\' Championship with Brabham.' }),

  R('fx-lemans-makers', 'endurance', 'WEC', 'easy', 'Name a manufacturer that won the 24 Hours of Le Mans overall', [
    ['Porsche', 60000], ['Ferrari', 58000], ['Toyota', 40000], ['Audi', 39000], ['Ford', 37000], ['Jaguar', 22000],
    ['Bentley', 18000], ['Peugeot', 15000], ['Mercedes-Benz', 14000], ['BMW', 13000], ['Mazda', 9000], ['McLaren', 8800],
    ['Matra', 2500], ['Alfa Romeo', 2400], ['Talbot-Lago', 900], ['Chenard-Walcker', 300],
  ], { 'Chenard-Walcker': 'Chenard-Walcker was a French automobile manufacturer whose car won the first 24 Hours of Le Mans in 1923.' }),

  R('fx-premier-class', 'two-wheels', 'MotoGP', 'easy', 'Name a premier-class (500cc or MotoGP) motorcycle world champion', [
    ['Valentino Rossi', 70000], ['Marc Márquez', 66000], ['Francesco Bagnaia', 30000, ['Pecco']], ['Jorge Lorenzo', 25000],
    ['Casey Stoner', 21000], ['Fabio Quartararo', 19000], ['Joan Mir', 12000], ['Mick Doohan', 11000], ['Nicky Hayden', 10500],
    ['Kevin Schwantz', 6000], ['Giacomo Agostini', 5800], ['Barry Sheene', 5500], ['Wayne Rainey', 4000], ['Eddie Lawson', 2500],
    ['Wayne Gardner', 2300], ['Kenny Roberts Jr.', 900],
  ], { 'Kenny Roberts Jr.': 'Kenny Roberts Jr. is an American former motorcycle racer who won the 2000 500cc World Championship.' }),

  R('fx-wrc-champions', 'rally', 'WRC', 'mid', 'Name a driver who won the World Rally Championship', [
    ['Sébastien Loeb', 40000], ['Sébastien Ogier', 30000], ['Colin McRae', 28000], ['Kalle Rovanperä', 25000],
    ['Carlos Sainz', 20000], ['Tommi Mäkinen', 12000], ['Petter Solberg', 11000], ['Ott Tänak', 9000],
    ['Thierry Neuville', 8000], ['Juha Kankkunen', 6000], ['Marcus Grönholm', 5500], ['Richard Burns', 5000],
    ['Walter Röhrl', 4800], ['Ari Vatanen', 4000], ['Didier Auriol', 2200], ['Hannu Mikkola', 2000], ['Björn Waldegård', 700],
  ], { 'Björn Waldegård': 'Björn Waldegård was a Swedish rally driver who became the first World Rally Champion for Drivers in 1979.' }),

  R('fx-aero-devices', 'technical', 'Tech', 'mid', 'Name an aerodynamic device used on racing cars', [
    ['Rear wing', 12000], ['Diffuser', 9000], ['Front wing', 8800], ['Drag reduction system', 8000, ['DRS']],
    ['Splitter', 5000], ['Venturi tunnel', 4000], ['Side skirt', 3000], ['Bargeboard', 2500], ['Vortex generator', 2400],
    ['Endplate', 1600], ['Dive plane', 1200, ['Canard']], ['Louvre', 1000], ['T-wing', 600], ['Gurney flap', 400],
  ], { 'Gurney flap': 'A Gurney flap is a small tab projecting from the trailing edge of a wing, named after racing driver Dan Gurney.' }),

  R('fx-sim-titles', 'sim-racing', 'Sim', 'mid', 'Name a racing simulator for PC or console', [
    ['iRacing', 30000], ['Gran Turismo 7', 28000, ['GT7']], ['Assetto Corsa', 24000], ['Forza Motorsport', 20000],
    ['Assetto Corsa Competizione', 15000, ['ACC']], ['Le Mans Ultimate', 9000, ['LMU']], ['rFactor 2', 7000],
    ['Automobilista 2', 5000, ['AMS2']], ['RaceRoom', 3500], ['Richard Burns Rally', 3000, ['RBR']], ['Live for Speed', 2500, ['LFS']],
    ['GTR 2', 1800], ['Grand Prix Legends', 700, ['GPL']],
  ], { 'Grand Prix Legends': 'Grand Prix Legends is a 1998 racing simulator by Papyrus Design Group set in the 1967 Formula One season.' }),

  R('fx-dtm-venues', 'gt-touring', 'DTM', 'mid', 'Name a circuit that has hosted a DTM race', [
    ['Hockenheimring', 22000], ['Nürburgring', 21000], ['Norisring', 8000], ['Red Bull Ring', 7800], ['Zandvoort', 7600],
    ['Brands Hatch', 7000], ['Lausitzring', 4000], ['Motorsport Arena Oschersleben', 3800, ['Oschersleben']], ['Assen', 3500],
    ['Misano', 3000], ['Sachsenring', 2900], ['Hungaroring', 2800], ['Zolder', 2000], ['AVUS', 1500], ['Diepholz Airfield Circuit', 200, ['Diepholz']],
  ], { 'Diepholz Airfield Circuit': 'The Diepholz Airfield Circuit is a temporary circuit on an airfield in Lower Saxony, Germany, that hosted DTM races.' }),

  R('fx-ring-corners', 'tracks-events', 'Ring', 'deep', 'Name a named section of the Nürburgring Nordschleife', [
    ['Karussell', 9000], ['Flugplatz', 6000], ['Fuchsröhre', 5000], ['Döttinger Höhe', 4600], ['Brünnchen', 4000],
    ['Pflanzgarten', 3600], ['Adenauer Forst', 3000], ['Bergwerk', 2900], ['Hatzenbach', 2500], ['Schwalbenschwanz', 2200],
    ['Hohe Acht', 2000], ['Wehrseifen', 1500], ['Aremberg', 1300], ['Kallenhard', 1000], ['Metzgesfeld', 800], ['Wippermann', 300],
  ], { Wippermann: 'Wippermann is a sequence of corners on the Nürburgring Nordschleife between Hohe Acht and Brünnchen.' }),

  R('fx-f1-constructors', 'open-wheel', 'F1', 'deep', 'Name a constructor that won a Formula One Grand Prix', [
    ['Ferrari', 90000], ['McLaren', 70000], ['Mercedes', 65000], ['Red Bull Racing', 60000, ['Red Bull']], ['Williams', 40000],
    ['Lotus', 22000], ['Renault', 21000], ['Brabham', 12000], ['Benetton', 11000], ['Tyrrell', 9000], ['Brawn GP', 8800, ['Brawn']],
    ['BRM', 5000], ['Cooper', 4800], ['Ligier', 3000], ['Jordan Grand Prix', 2800, ['Jordan']], ['Matra', 2000], ['March Engineering', 1500, ['March']],
    ['Wolf', 1200], ['Hesketh', 1100], ['Shadow', 900], ['Penske', 400],
  ], { Penske: 'Penske Cars was an American Formula One constructor that won the 1976 Austrian Grand Prix with John Watson.' }),

  R('fx-lemans-winners', 'endurance', 'Le Mans', 'deep', 'Name a driver who won the 24 Hours of Le Mans overall', [
    ['Tom Kristensen', 20000], ['Jacky Ickx', 15000], ['Fernando Alonso', 14000], ['Derek Bell', 9000], ['Allan McNish', 8000],
    ['André Lotterer', 6000], ['Sébastien Buemi', 5800], ['Brendon Hartley', 5600], ['Kazuki Nakajima', 4000], ['Timo Bernhard', 3000],
    ['Earl Bamber', 2900], ['Nick Tandy', 2800], ['Romain Dumas', 2500], ['Emanuele Pirro', 2000], ['Frank Biela', 1800],
    ['Henri Pescarolo', 1500], ['Hurley Haywood', 1000], ['Gijs van Lennep', 500],
  ], { 'Gijs van Lennep': 'Gijs van Lennep is a Dutch racing driver who won the 24 Hours of Le Mans in 1971 and 1976.' }),
];

const title = (answer) => answer.replace(/ /g, '_');
const POPULARITY = new Map();
const FACTS = new Map();
for (const d of DATA) {
  for (const [answer, pop] of d.rows) POPULARITY.set(title(answer), pop);
  for (const [answer, fact] of Object.entries(d.facts)) FACTS.set(title(answer), fact);
}

export const registry = DATA.map((d) => ({
  id: d.id,
  group: d.group,
  series: d.series,
  difficulty: d.difficulty,
  params: () => ({}),
  prompt: () => d.prompt,
  resolve: async () => d.rows.map(([answer, popularity, aliases]) => ({
    answer, popularity, wiki: title(answer), ...(aliases ? { aliases } : {}),
  })),
}));

/** Fixed answer rows by prompt text (for scripts/ui-check.mjs). */
export const answersByPrompt = Object.fromEntries(DATA.map((d) => [d.prompt, d.rows.map((r) => r[0])]));

export function makeSrc() {
  return {
    wiki: {
      async pageviews(titles) { return new Map([...titles].map((t) => [t, POPULARITY.get(t) ?? 1])); },
      async summaries(titles) { return new Map([...titles].filter((t) => FACTS.has(t)).map((t) => [t, FACTS.get(t)])); },
    },
  };
}
