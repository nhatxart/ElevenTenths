// Wikipedia category "Group B cars" (verified 2026-12-11: 23 members), with the natural
// names players use for the Group B versions of each model.
const DROP = new Set([
  'Group B', // the class article itself
  'Porsche 911 (classic)', // duplicate of Porsche 911
  'Ferrari F40', // planned for Group B, never homologated (the class ended first)
]);
// The category lists the road car article for some models; the Group B car has its own.
const RENAME = new Map([
  ['Austin Metro', { answer: 'MG Metro 6R4', wiki: 'MG Metro 6R4' }],
]);
// Members that are road-car articles. Their Group B versions have no page of their own (the
// titles below redirect to a section of the road car, checked 2026-12-16), so the answer keeps
// the road-car page but shows the Group B name; the road-car name stays an alias.
const DISPLAY = new Map([
  ['Peugeot 205', 'Peugeot 205 T16'],
  ['Opel Manta', 'Opel Manta 400'],
  ['Porsche 911', 'Porsche 911 SC RS'],
]);
const ALIASES = {
  'Audi Quattro': ['Audi Sport Quattro', 'Audi Sport Quattro S1', 'Sport Quattro', 'Sport Quattro S1', 'Quattro S1', 'Quattro A2', 'Audi Quattro A2', 'Audi Quattro A1', 'Audi Sport Quattro S1 E2', 'Ur-Quattro'],
  'MG Metro 6R4': ['Metro 6R4', 'Austin Metro 6R4', 'Rover Metro 6R4', '6R4', 'MG Metro'],
  'Citroën BX 4TC': ['BX 4TC', 'Citroen BX', 'Citroën BX'],
  'Citroën Visa Trophée': ['Visa Trophée', 'Citroen Visa', 'Citroën Visa'],
  'Ferrari 288 GTO': ['288 GTO', 'Ferrari GTO', 'Ferrari 288'],
  'Ford Escort RS 1700T': ['Escort RS1700T', 'Ford Escort RS1700T', 'RS1700T', 'RS 1700T'],
  'Ford RS200': ['RS200', 'RS 200', 'Ford RS 200'],
  'Lancia Delta S4': ['Delta S4', 'Lancia S4', 'Delta S4 Stradale'],
  'Lancia Rally 037': ['Lancia 037', 'Rally 037', '037', 'Lancia Rally', 'Lancia 037 Rally'],
  'Mazda RX-7': ['RX-7', 'RX7', 'Mazda RX-7 Group B', 'Mazda RX7'],
  'Mitsubishi Starion': ['Starion', 'Starion 4WD', 'Mitsubishi Starion 4WD'],
  'Nissan 240RS': ['240RS', '240 RS', 'Nissan 240 RS', 'Nissan Silvia 240RS', 'Silvia 240RS'],
  'Opel Manta': ['Opel Manta 400', 'Manta 400', 'Manta'],
  'Peugeot 205': ['Peugeot 205 T16', 'Peugeot 205 Turbo 16', '205 T16', '205 Turbo 16', 'Peugeot 205 T16 E2', '205 T16 E2'],
  'Porsche 911': ['Porsche 911 SC RS', '911 SC RS', 'Porsche 911 SC'],
  'Porsche 959': ['959'],
  'Renault 5 Turbo': ['R5 Turbo', 'Renault R5 Turbo', '5 Turbo', 'Renault 5 Maxi Turbo', 'R5 Maxi Turbo', 'Maxi Turbo'],
  'Toyota Celica Twin-Cam Turbo': ['Celica Twin-Cam Turbo', 'Celica TCT', 'Toyota Celica TCT', 'Toyota Celica', 'Celica'],
  'Lada VFTS': ['VFTS', 'Lada 2105 VFTS'],
  'BMW M1': ['M1'],
};

export default {
  id: 'rally-group-b-car',
  group: 'rally',
  series: 'WRC',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a car homologated or built for Group B (1982-86)',
  explain: () => 'Members of the Wikipedia category "Group B cars" (the Ferrari F40, never homologated, is excluded).',
  async resolve(p, src) {
    const titles = await src.wiki.categoryMembers('Group B cars', { depth: 0, limit: 200 });
    return titles
      .filter((t) => !DROP.has(t))
      .map((t) => RENAME.get(t) ?? { answer: t, wiki: t })
      .map((a) => {
        const shown = DISPLAY.get(a.answer);
        const aliases = [...(ALIASES[a.answer] ?? []), ...(shown ? [a.answer] : [])].filter((x) => x !== (shown ?? a.answer));
        return { ...a, answer: shown ?? a.answer, aliases };
      });
  },
};
