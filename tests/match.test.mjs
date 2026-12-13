import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, autoAliases, judge } from '../src/engine/match.mjs';

function mk(answer, extra = {}) {
  const wiki = extra.wiki;
  const aliases = [...(extra.aliases || []), ...autoAliases(answer, wiki)];
  return { answer, aliases, wiki, popularity: extra.popularity ?? 0, tier: extra.tier ?? 'green', points: extra.points ?? 30 };
}

const round = {
  answers: [
    mk('Max Verstappen', { popularity: 900, tier: 'eleven', points: 100 }),
    mk('Jos Verstappen', { popularity: 50, tier: 'purple', points: 85 }),
    mk('Kimi Räikkönen', { popularity: 500, aliases: ['Räikkönen'] }),
    mk('Sergio Pérez', { popularity: 400, aliases: ['Checo'] }),
  ],
};

test('normalize', () => {
  assert.equal(normalize('Kimi Räikkönen'), 'kimiraikkonen');
  assert.equal(normalize('Fast & Furious!'), 'fastandfurious');
  assert.equal(normalize(''), '');
});

test('autoAliases', () => {
  assert.deepEqual(autoAliases('Max Verstappen'), ['Verstappen']);
  const a = autoAliases('Monaco (circuit)', 'Circuit de Monaco (track)');
  assert.ok(a.includes('Monaco'));
  assert.ok(a.includes('Circuit de Monaco'));
  assert.ok(!autoAliases('Max Lee').includes('Lee'));
});

test('exact accent-insensitive match is not corrected', () => {
  const r = judge(round, 'raikkonen');
  assert.equal(r.ok, true);
  assert.equal(r.answer.answer, 'Kimi Räikkönen');
  assert.equal(r.corrected, false);
});

test('alias and ambiguity', () => {
  assert.equal(judge(round, 'Checo').answer.answer, 'Sergio Pérez');
  assert.equal(judge(round, '  VERSTAPPEN ').answer.answer, 'Max Verstappen');
  assert.equal(judge(round, 'Jos Verstappen').answer.answer, 'Jos Verstappen');
});

test('typo is fuzzy matched and corrected', () => {
  const r = judge(round, 'Raikonnen');
  assert.equal(r.ok, true);
  assert.equal(r.answer.answer, 'Kimi Räikkönen');
  assert.equal(r.corrected, true);
  assert.equal(r.tier, 'green');
  assert.equal(r.points, 30);
});

test('misses', () => {
  for (const s of ['', '   ', 'x'.repeat(300), 'Max', 'Hamilton']) {
    const r = judge(round, s);
    assert.equal(r.ok, false);
    assert.equal(r.tier, 'barriers');
    assert.equal(r.points, 0);
    assert.equal(r.corrected, false);
  }
});

test('does not mutate inputs', () => {
  const copy = structuredClone(round);
  judge(round, 'raikonnen');
  assert.deepEqual(round, copy);
});

test('autoAliases: no generic single-word aliases', () => {
  const a = autoAliases('Silverstone Circuit');
  assert.ok(a.includes('Silverstone'));
  assert.ok(!a.includes('Circuit'));
  const m = autoAliases('Monaco Grand Prix');
  assert.ok(!m.includes('Prix') && !m.includes('Grand'));
  assert.ok(autoAliases('Lewis Hamilton').includes('Hamilton'));
});

test('autoAliases: prefix and suffix stripping', () => {
  assert.ok(autoAliases('Circuit de Spa-Francorchamps').includes('Spa-Francorchamps'));
  assert.ok(autoAliases('Autodromo Nazionale Monza').includes('Monza'));
  assert.ok(autoAliases('Suzuka International Racing Course').every((x) => x !== 'Course'));
  assert.ok(autoAliases('Bahrain International Circuit').includes('Bahrain'));
  assert.ok(autoAliases('Indianapolis Motor Speedway').includes('Indianapolis'));
  assert.ok(autoAliases('Autódromo Internacional Nelson Piquet').includes('Nelson Piquet'));
  // remainder too short: no alias
  assert.ok(!autoAliases('Spa Circuit').includes('Spa'));
});

test('normalize strips combining marks and handles decomposed input', () => {
  assert.equal(normalize('Raikk\u00f6nen'), 'raikkonen');
  assert.equal(normalize('Pe\u0301rez'), 'perez');
  assert.equal(normalize('\u00c5land'), 'aland');
});

test('fuzzy tie-break: lowest distance first, then popularity', () => {
  const r = { answers: [
    { answer: 'Kimi Raikkonen', popularity: 1, tier: 'green', points: 30 },
    { answer: 'Kimmi Raikkonen', popularity: 999, tier: 'green', points: 30 },
  ] };
  // distance 0 to the exact-normalized? input equals the first exactly -> exact path
  assert.equal(judge(r, 'kimiraikkonen').answer.answer, 'Kimi Raikkonen');
  const r2 = { answers: [
    { answer: 'Abcdefgh', popularity: 1, tier: 'green', points: 30 },
    { answer: 'Abcdefgx', popularity: 500, tier: 'green', points: 30 },
    { answer: 'Abcdefyy', popularity: 900, tier: 'green', points: 30 },
  ] };
  // 'abcdefgh' typo "abcdefgz": distance 1 to first two, 2 to third -> popularity picks second, not third
  const j = judge(r2, 'Abcdefgz');
  assert.equal(j.answer.answer, 'Abcdefgx');
  assert.equal(j.corrected, true);
});

test('autoAliases: subtitle separators', () => {
  const g = autoAliases('Gran Turismo 3: A-Spec');
  assert.ok(g.includes('Gran Turismo 3'));
  assert.ok(g.includes('Gran Turismo 3 A-Spec'));
  const n = autoAliases('Need for Speed: Most Wanted');
  assert.ok(n.includes('Need for Speed Most Wanted'));
  assert.ok(!n.includes('Need for Speed'));
  assert.ok(autoAliases('Forza Horizon 4 - Ultimate Edition').includes('Forza Horizon 4'));
  assert.ok(!autoAliases('Racing: Something Long Here').includes('Racing'));
});

test('autoAliases: subtitle rest alias and bare-title rules', () => {
  const mw = autoAliases('Need for Speed: Most Wanted');
  assert.ok(mw.includes('Most Wanted'));
  const r = { answers: [
    { answer: 'Need for Speed: Most Wanted', aliases: autoAliases('Need for Speed: Most Wanted'), tier: 'green', points: 30 },
    { answer: 'Need for Speed: Rivals', aliases: autoAliases('Need for Speed: Rivals'), tier: 'green', points: 30 },
  ] };
  assert.equal(judge(r, 'Most Wanted').answer.answer, 'Need for Speed: Most Wanted');
  for (const t of ['Carbon', 'Rivals', 'Heat', 'Payback']) {
    assert.ok(!autoAliases(`Need for Speed: ${t}`).includes('Need for Speed'), t);
    assert.ok(autoAliases(`Need for Speed: ${t}`).includes(t) || normalize(t).length < 4, t);
  }
  assert.ok(autoAliases('Gran Turismo 3: A-Spec').includes('Gran Turismo 3'));
  assert.ok(autoAliases('Gran Turismo IV: Prologue').includes('Gran Turismo IV'));
  assert.ok(autoAliases('Forza Horizon 4 - Ultimate Edition').includes('Forza Horizon 4'));
});

test('autoAliases: generic remainders, digits and new stop words', () => {
  assert.ok(!autoAliases('Grand Prix Circuit').includes('Grand Prix'));
  assert.ok(!autoAliases('Circuit Racing').includes('Racing'));
  assert.ok(!autoAliases('F1 2021').includes('2021'));
  for (const w of ['Package', 'Engineering', 'Climb', 'Simulator', 'Point']) {
    assert.ok(!autoAliases(`Something ${w}`).includes(w), w);
  }
  assert.ok(autoAliases('Daytona International Speedway').includes('Daytona'));
  assert.ok(autoAliases('Watkins Glen International').includes('Watkins Glen'));
});

test('autoAliases: driver surnames are not stop words; Formula C is not numbered', () => {
  assert.ok(autoAliases('Damon Hill').includes('Hill'));
  assert.ok(autoAliases('Graham Hill').includes('Hill'));
  assert.ok(autoAliases('Pikes Peak International Hill Climb').every((a) => a !== 'Climb' && a !== 'Hill Climb'));
  assert.ok(!autoAliases('Formula C: Something Else').includes('Formula C'));
  assert.ok(!autoAliases('Group C: Something Else').includes('Group C'));
  assert.ok(autoAliases('Gran Turismo IV: Something Else').includes('Gran Turismo IV'));
  assert.ok(autoAliases('Gran Turismo 3: Something Else').includes('Gran Turismo 3'));
});

test('autoAliases: surname:false disables only the last-token alias', () => {
  assert.ok(autoAliases('Max Verstappen').includes('Verstappen'));
  assert.ok(!autoAliases('Max Verstappen', undefined, { surname: false }).includes('Verstappen'));
  const a = autoAliases('Silverstone Circuit', undefined, { surname: false });
  assert.ok(a.includes('Silverstone'), 'suffix stripping stays');
  const w = autoAliases('Flat-six engine', 'Flat-six engine (motor)', { surname: false });
  assert.ok(!w.includes('engine'));
});

test('a bare stop word is never fuzzy-credited, but still matches exactly', () => {
  const r = { answers: [{ answer: 'H engine', tier: 'green', points: 30 }, { answer: 'V engine', tier: 'green', points: 30 }] };
  for (const x of ['engine', ' Engines ', 'racing engine']) assert.equal(judge(r, x).ok, false, x);
  assert.equal(judge(r, 'H engne').answer.answer, 'H engine'); // ordinary typos still fuzzy-match
  assert.equal(judge({ answers: [{ answer: 'Speedway', tier: 'green', points: 30 }] }, 'speedway').ok, true);
});

// --- Beta findings: fuzzy correction must never cross a change in numbers or short codes. ---

const one = (answer, extra) => ({ answers: [mk(answer, extra)] });
const accepts = (r, input, expected) => {
  const j = judge(r, input);
  assert.equal(j.ok, true, `${input} should be accepted`);
  assert.equal(j.answer.answer, expected, input);
};
const rejects = (r, input) => assert.equal(judge(r, input).ok, false, `${input} should be rejected`);

test('fuzzy: a different model number or code is rejected, a typo in the words is not', () => {
  const cases = [
    ['McLaren 720S', {}, 'McLaren 570S', 'McLarn 720S'],
    ['Porsche 963', {}, 'Porsche 962', 'Porshe 963'],
    ['Cosworth DFR', {}, 'Cosworth DFW', 'Cosworht DFR'],
    ['Peugeot 205', { aliases: ['Peugeot 205 T16'] }, 'Peugeot 206 T16', 'Peugot 205 T16'],
    ['Mario Kart 8', {}, 'Mario Kart 9', 'Mario Cart 8'],
    ['Gran Turismo 5', { aliases: ['GT5'] }, 'GT3', 'Gran Tursimo 5'],
    ['Asphalt 8: Airborne', {}, 'Asphalt 10', 'Asphallt 8'],
  ];
  for (const [answer, extra, wrong, typo] of cases) {
    const r = one(answer, extra);
    rejects(r, wrong);
    accepts(r, typo, answer);
    assert.equal(judge(r, typo).corrected, true, typo);
  }
});

test('fuzzy: an extra number the key lacks is rejected', () => {
  const r = one('Daytona USA');
  rejects(r, 'Daytona USA 3');
  rejects(r, 'Daytona USA 2');
  accepts(r, 'Daytonna USA', 'Daytona USA');
});

test('fuzzy: a year-prefixed event does not slide to another year', () => {
  const name = 'Monaco Grand Prix';
  const r = one('2024 Monaco Grand Prix', { aliases: [name, `${name} 2024`, 'Monaco GP', '2024 Monaco GP', 'Monaco 2024'] });
  rejects(r, '2023 Monaco');
  rejects(r, '2023 Monaco GP');
  accepts(r, '2024 Monacco GP', '2024 Monaco Grand Prix');
});

test('fuzzy: a missing number is rejected unless the subtitle names the game', () => {
  rejects(one('Gran Turismo 3'), 'Gran Turismo');
  rejects(one('Mario Kart 8'), 'Mario Kart');
  accepts(one('Asphalt 8: Airborne'), 'Asphalt Airborne', 'Asphalt 8: Airborne');
  // An edition tag is not a distinguishing subtitle.
  rejects(one('Forza Horizon 4 - Ultimate Edition'), 'Forza Horizon Ultimate Edition');
});

test('fuzzy: ordinary word typos are still corrected', () => {
  accepts(one('Lewis Hamilton'), 'Hamiltn', 'Lewis Hamilton');
  accepts(one('Sébastien Loeb'), 'Sebastian Loeb', 'Sébastien Loeb');
  accepts(one('Timo Scheider'), 'Timo Schneider', 'Timo Scheider');
  accepts({ answers: [mk('H engine'), mk('V engine')] }, 'H engne', 'H engine');
  accepts(one('Gran Turismo 3: A-Spec'), 'Gran Turismmo 3', 'Gran Turismo 3: A-Spec');
});

test('a spacing difference around a number is not a different number', () => {
  accepts(one('Gran Turismo 5', { aliases: ['GT5'] }), 'GT 5', 'Gran Turismo 5');
  accepts(one('McLaren 720S'), 'Mclaren 720 S', 'McLaren 720S');
});

test('an exact name beats another answer\'s alias, however popular', () => {
  const r = { answers: [
    { answer: 'Senna', popularity: 1, tier: 'purple', points: 85 },
    { answer: 'Ayrton Senna', aliases: ['Senna'], popularity: 999, tier: 'yellow', points: 10 },
  ] };
  const j = judge(r, 'senna');
  assert.equal(j.answer.answer, 'Senna');
  assert.equal(j.corrected, false);
  assert.equal(judge(r, 'Ayrton Senna').answer.answer, 'Ayrton Senna');
});

test('a year plus a yearless alias matches the answer of that year only', () => {
  const sp = (year) => mk(`${year} São Paulo Grand Prix`, {
    aliases: ['Brazilian Grand Prix', 'Brazilian GP', 'São Paulo Grand Prix', `São Paulo Grand Prix ${year}`, 'São Paulo GP', `${year} São Paulo GP`],
  });
  const r = { answers: [sp(2023), mk('2024 Monaco Grand Prix', { aliases: ['Monaco GP'] })] };
  accepts(r, '2023 Brazilian Grand Prix', '2023 São Paulo Grand Prix');
  accepts(r, 'Brazilian GP 2023', '2023 São Paulo Grand Prix');
  rejects(r, '2024 Brazilian Grand Prix');
  rejects(r, '2023 Monaco GP');
  accepts(r, '2024 Monaco GP', '2024 Monaco Grand Prix');
});
