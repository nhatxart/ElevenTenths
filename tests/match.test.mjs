import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, autoAliases, judge } from '../src/engine/match.mjs';
import * as MATCH from '../src/engine/match.mjs';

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

// --- Review fix round 1 ---

test('fuzzy: ordinary typos in short words are corrected (only digit tokens are protected on input)', () => {
  accepts(one('2023 Monaco Grand Prix'), '2023 Monaco Grand Prx', '2023 Monaco Grand Prix');
  accepts(one('Rhys Millen'), 'Ryhs Millen', 'Rhys Millen');
  accepts(one('Max Verstappen'), 'Mx Verstappen', 'Max Verstappen');
});

test('Jnr / Snr are the same suffix as Jr / Sr, and Jr is never Sr', () => {
  accepts(one('Dale Earnhardt Jr.'), 'Dale Earnhardt Jnr', 'Dale Earnhardt Jr.');
  accepts(one('Al Unser Jr.'), 'Al Unser Jnr', 'Al Unser Jr.');
  assert.equal(normalize('Al Unser Snr'), normalize('Al Unser Sr.'));
  rejects(one('Dale Earnhardt Jr.'), 'Dale Earnhardt Sr');
  rejects(one('Al Unser Jr.'), 'Al Unser Snr');
});

test('letters NFKD cannot strip are folded, not split into codes', () => {
  assert.equal(normalize('Marco Sørensen'), 'marcosorensen');
  assert.equal(normalize('Bjørn Waldegaard'), 'bjornwaldegaard');
  assert.equal(normalize('Łukasz Æsir Œuvre Straße Đorđe Þór Kıvanç'), 'lukaszaesiroeuvrestrassedordethorkivanc');
  for (const [answer, typed] of [['Marco Sørensen', 'Marco Sorensen'], ['Bjørn Waldegaard', 'Bjorn Waldegaard'],
    ['Marco Sørensen', 'Marco Sorensn'], ['Bjørn Waldegaard', 'Bjorn Waldegard']]) {
    accepts(one(answer), typed, answer);
  }
});

test('standalone roman numerals II-XX read as numbers', () => {
  assert.equal(normalize('Gran Turismo IV'), normalize('Gran Turismo 4'));
  assert.equal(normalize('Lancer Evolution IX'), normalize('Lancer Evolution 9'));
  accepts(one('Gran Turismo 4'), 'Gran Turismo IV', 'Gran Turismo 4');
  accepts(one('Gran Turismo 4'), 'Gran Turismmo IV', 'Gran Turismo 4');
  rejects(one('Gran Turismo 4'), 'Gran Turismo III');
  rejects(one('Gran Turismo 4'), 'Gran Turismo V');
  // Not numerals: single V / I / X, or letters inside a word or code.
  assert.equal(normalize('V8'), 'v8');
  assert.equal(normalize('Group C'), 'groupc');
  assert.equal(normalize('I'), 'i');
  assert.equal(normalize('Mazda MX-5'), 'mazdamx5');
  assert.equal(normalize('X Games'), 'xgames');
  assert.equal(normalize('V-Series'), 'vseries');
  assert.equal(normalize('Nissan GT-R'), 'nissangtr');
  assert.equal(normalize('Vixen Civic'), 'vixencivic');
});

test('all beta wrong-accepts stay rejected', () => {
  rejects(one('McLaren 720S'), 'McLaren 570S');
  rejects(one('Porsche 963'), 'Porsche 962');
  rejects(one('Cosworth DFR'), 'Cosworth DFW');
  rejects(one('Mario Kart 8'), 'Mario Kart 9');
  rejects(one('Daytona USA'), 'Daytona USA 3');
  rejects(one('Asphalt 8: Airborne'), 'Asphalt 10');
  rejects(one('2023 Monaco Grand Prix', { aliases: ['2023 Monaco GP', 'Monaco 2023'] }), '2025 Monaco');
  rejects(one('Team 7'), 'Team 8');
});

test('performance: a 600-answer round judges many inputs quickly', () => {
  const answers = [];
  const word = (i) => Array.from(String(i).padStart(3, '0'), (d) => 'bcdfghklmn'[d] + 'aeiou'[d % 5]).join('');
  for (let i = 0; i < 600; i++) answers.push(mk(`${word(i)}ton Racer ${900 + i} GT${i % 7}`));
  const r = { answers };
  const target = `${word(12)}ton Racer 912 GT5`;
  const typo = target.replace('ton', 'tn');
  const inputs = [typo, `${word(599)}tn`, `${word(300)}ton Racer 1200 GT6`, 'nothing like it', 'x 1 '.repeat(60)];
  const t0 = performance.now();
  for (let k = 0; k < 20; k++) for (const s of inputs) judge(r, s);
  const ms = performance.now() - t0;
  assert.ok(ms < 2000, `100 judgements over 600 answers took ${ms.toFixed(0)} ms`);
  accepts(r, typo, target);
});

// --- Review fix round 2 ---

test('3-letter codes with a y stay protected; y is a vowel only in longer words', () => {
  const r = one('Cosworth DFY');
  for (const s of ['Cosworth DFX', 'Cosworth DFV', 'Cosworth DFR']) rejects(r, s);
  accepts(r, 'Cosworht DFY', 'Cosworth DFY');
  rejects(one('BYD Seal'), 'BYF Seal');
  accepts(one('Rhys Millen'), 'Ryhs Millen', 'Rhys Millen');
  accepts(one('Lynn Swann'), 'Lyn Swann', 'Lynn Swann');
});

test('a typed Jr / Sr is never dropped to reach the other generation', () => {
  rejects(one('Dale Earnhardt'), 'Dale Earnhardt Jr');
  rejects(one('Dale Earnhardt'), 'Dale Earnhardt Jnr');
  rejects(one('Nelson Piquet'), 'Nelson Piquet Jr.');
  rejects(one('Bill Vukovich'), 'Bill Vukovich Jr');
  rejects(one('Dale Earnhardt Jr.'), 'Dale Earnhardt Sr');
  accepts(one('Dale Earnhardt Jr.'), 'Dale Earnhart Jr', 'Dale Earnhardt Jr.');
});

test('autoAliases: a 3+ token name is also accepted without its first given name', () => {
  const a = autoAliases('José Froilán González');
  assert.ok(a.includes('Froilán González'));
  accepts(one('José Froilán González'), 'Froilán González', 'José Froilán González');
  accepts(one('José Froilán González'), 'Froilan Gonzalez', 'José Froilán González');
  accepts(one('Juan Pablo Montoya'), 'Pablo Montoya', 'Juan Pablo Montoya');
  // Never a single-token alias from this rule; two-token names are unchanged.
  assert.deepEqual(autoAliases('Max Verstappen'), ['Verstappen']);
  for (const x of autoAliases('Jean-Éric Vergne Junior')) assert.ok(/\s/.test(x) || x === 'Junior');
  // Not for non-name answers: digits, generic remainders, or surname:false recipes.
  assert.ok(!autoAliases('Gran Turismo 7 Prologue').includes('Turismo 7 Prologue'));
  assert.ok(!autoAliases('Red Bull Racing').includes('Bull Racing'));
  assert.ok(autoAliases('Pedro de la Rosa').includes('de la Rosa'));
  assert.ok(!autoAliases('Monaco Grand Prix').includes('Grand Prix'));
  assert.ok(!autoAliases('José Froilán González', null, { surname: false }).includes('Froilán González'));
});

test('nameShaped: people, not circuits, games, cars or studios', () => {
  const { nameShaped } = MATCH;
  for (const x of ['José Froilán González', 'Pedro de la Rosa', 'Nelson Piquet Jr.', 'Jean-Éric Vergne']) assert.ok(nameShaped(x), x);
  for (const x of ['Circuit de la Sarthe', 'Gran Turismo Sport', 'Mercedes-AMG GT R', 'Slightly Mad Studios', 'Forza Motorsport 7', 'Silverstone'])
    assert.ok(!nameShaped(x), x);
  assert.ok(!autoAliases('Gran Turismo Sport').includes('Turismo Sport'));
  assert.ok(!autoAliases('José Froilán González', null, { person: false }).includes('Froilán González'));
});
