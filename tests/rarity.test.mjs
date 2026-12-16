import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assignTiers } from '../src/engine/rarity.mjs';

const count = (out, id) => out.filter((a) => a.tier === id).length;
const mk = (n, extra = () => ({})) =>
  Array.from({ length: n }, (_, i) => ({ answer: `A${String(i).padStart(2, '0')}`, wiki: `A${i}`, popularity: n - i, ...extra(i) }));

test('empty input gives empty output', () => {
  assert.deepEqual(assignTiers([]), []);
});

test('20 answers split into percentile bands with one eleven', () => {
  const raw = mk(20);
  const out = assignTiers(raw);
  assert.equal(count(out, 'yellow'), 4);
  assert.equal(count(out, 'green'), 6);
  assert.equal(count(out, 'latebraker'), 5);
  assert.equal(count(out, 'purple'), 4);
  assert.equal(count(out, 'eleven'), 1);
  assert.equal(out[19].tier, 'eleven');
  assert.equal(out[19].points, 100);
  assert.equal(out[0].tier, 'yellow');
  assert.equal(out[0].points, 10);
});

test('eleven is the lowest-popularity answer that has wiki', () => {
  const raw = mk(20);
  delete raw[19].wiki;
  const out = assignTiers(raw);
  assert.equal(out[18].tier, 'eleven');
  assert.equal(count(out, 'eleven'), 1);
  assert.equal(out[19].tier, 'purple');
});

test('eleven falls back to lowest ranked answer when none has wiki', () => {
  const raw = mk(10).map(({ wiki, ...r }) => r);
  const out = assignTiers(raw);
  assert.equal(out[9].tier, 'eleven');
  assert.equal(count(out, 'eleven'), 1);
});

test('answers without popularity are purple and not ranked', () => {
  const raw = [...mk(10), { answer: 'Zed' }, { answer: 'Yan', popularity: undefined }];
  const out = assignTiers(raw);
  assert.equal(out[10].tier, 'purple');
  assert.equal(out[11].tier, 'purple');
  assert.equal(out[10].points, 85);
  assert.equal(count(out, 'yellow'), 2); // ceil(.2*10)
  assert.equal(count(out, 'eleven'), 1);
});

test('all unranked: throws instead of shipping an all-purple set', () => {
  assert.throws(() => assignTiers([{ answer: 'a' }, { answer: 'b' }]), RangeError);
});

test('fewer than 80% ranked: throws', () => {
  const raw = [...mk(7), ...['X1', 'X2', 'X3'].map((answer) => ({ answer, wiki: answer }))];
  assert.throws(() => assignTiers(raw), /rank/);
  // zero popularity does not count as ranked either
  const z = [...mk(7), ...['X1', 'X2', 'X3'].map((answer) => ({ answer, wiki: answer, popularity: 0 }))];
  assert.throws(() => assignTiers(z), /rank/);
  // exactly 80% is enough
  assert.doesNotThrow(() => assignTiers([...mk(8), { answer: 'X1' }, { answer: 'X2' }]));
});

test('8 answers: every tier count >= 1 except oversteer', () => {
  const out = assignTiers(mk(8));
  for (const id of ['yellow', 'green', 'latebraker', 'purple', 'eleven']) {
    assert.ok(count(out, id) >= 1, id);
  }
  assert.equal(count(out, 'oversteer'), 0);
  assert.equal(count(out, 'barriers'), 0);
});

test('oversteer: top-40% answer far more popular than sitelinks predict', () => {
  // pop = 1000 * (sitelinks+1); answer index 3 has sitelinks of a minor entity but 20x popularity
  const raw = Array.from({ length: 20 }, (_, i) => {
    const sitelinks = 100 - i * 4;
    return { answer: `A${String(i).padStart(2, '0')}`, wiki: `A${i}`, sitelinks, popularity: 1000 * (sitelinks + 1) };
  });
  raw[3] = { ...raw[3], sitelinks: 4, popularity: 20 * 1000 * 89 };
  const out = assignTiers(raw);
  assert.equal(out[3].tier, 'oversteer');
  assert.equal(out[3].points, 15);
  assert.ok(count(out, 'oversteer') <= 2);
});

test('oversteer capped at 2, eleven never replaced', () => {
  const raw = Array.from({ length: 20 }, (_, i) => {
    const sitelinks = 100 - i * 4;
    return { answer: `A${String(i).padStart(2, '0')}`, wiki: `A${i}`, sitelinks, popularity: 1000 * (sitelinks + 1) };
  });
  for (const [k, i] of [0, 1, 2].entries()) raw[i] = { ...raw[i], sitelinks: 50, popularity: 60 * 1000 * (60 - k) };
  const out = assignTiers(raw);
  assert.equal(count(out, 'oversteer'), 2);
  assert.equal(count(out, 'eleven'), 1);
});

test('no oversteer with fewer than 10 answers having sitelinks', () => {
  const raw = mk(12, (i) => (i < 9 ? { sitelinks: 10 + i } : {}));
  raw[0].popularity = 1e9;
  assert.equal(count(assignTiers(raw), 'oversteer'), 0);
});

test('no oversteer when all sitelinks are equal (undefined slope)', () => {
  const raw = mk(15, () => ({ sitelinks: 30 }));
  raw[0].popularity = 1e9;
  assert.equal(count(assignTiers(raw), 'oversteer'), 0);
});

test('ties are broken stably but not alphabetically', () => {
  const names = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet'];
  const top = mk(10).map((r) => ({ ...r, popularity: r.popularity * 1000 }));
  const raw = [...top, ...names.map((answer) => ({ answer, wiki: answer, popularity: 5 }))];
  const a = assignTiers(raw);
  const b = assignTiers([...raw].reverse());
  const m = (out) => Object.fromEntries(out.map((x) => [x.answer, x.tier]));
  assert.deepEqual(m(a), m(b));
  const order = ['yellow', 'oversteer', 'green', 'latebraker', 'purple', 'eleven'];
  const rank = (x) => order.indexOf(m(a)[x]);
  assert.ok(new Set(names.map(rank)).size > 1, 'tied block spans tiers');
  // some alphabetically earlier name sits in a rarer tier than a later one
  const inverted = names.some((x, i) => names.slice(i + 1).some((y) => rank(x) > rank(y)));
  assert.ok(inverted, 'tie-break is not alphabetical');
});

test('gem is not the alphabetically last of answers tied at the bottom', () => {
  // 12 ranked answers, then 2 Z-names tied at zero views: the gem must come from the ranked ones.
  const raw = [...mk(12), { answer: 'Zolder', wiki: 'Zolder', popularity: 0 }, { answer: 'Zytek', wiki: 'Zytek', popularity: 0 }];
  const out = assignTiers(raw);
  const gem = out.find((a) => a.tier === 'eleven');
  assert.equal(gem.answer, 'A11');
  assert.equal(out.find((a) => a.answer === 'Zolder').tier, 'purple');
  assert.equal(out.find((a) => a.answer === 'Zytek').tier, 'purple');
});

test('gem comes from the lowest positive tie group, chosen by hash, preferring a wiki page', () => {
  const raw = [...mk(10).map((r) => ({ ...r, popularity: r.popularity + 10 })),
    { answer: 'Zakspeed', wiki: 'Z1', popularity: 1 }, { answer: 'Zeltweg', wiki: 'Z2', popularity: 1 }, { answer: 'Nowiki', popularity: 1 }];
  const out = assignTiers(raw);
  const gem = out.find((a) => a.tier === 'eleven');
  assert.equal(gem.popularity, 1);
  assert.ok(['Zakspeed', 'Zeltweg'].includes(gem.answer));
  // same pick whatever the input order
  assert.equal(assignTiers([...raw].reverse()).find((a) => a.tier === 'eleven').answer, gem.answer);
});

test('all ranked answers tied: still tiers, gem chosen by hash', () => {
  const raw = ['d', 'b', 'a', 'c', 'e', 'f', 'g', 'h'].map((answer) => ({ answer, wiki: answer, popularity: 5 }));
  const out = assignTiers(raw);
  assert.equal(count(out, 'eleven'), 1);
  assert.equal(assignTiers([...raw].reverse()).find((a) => a.tier === 'eleven').answer, out.find((a) => a.tier === 'eleven').answer);
});

test('every popularity <= 0: throws', () => {
  const raw = mk(10).map((r) => ({ ...r, popularity: 0 }));
  assert.throws(() => assignTiers(raw), RangeError);
});

test('sitelinks-scale set: the gem is in the bottom tie group, not a rare-but-unique value', () => {
  // 120 answers with small-integer popularity (sitelinks): heavy ties at the low end.
  let x = 7;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const raw = Array.from({ length: 120 }, (_, i) => ({
    answer: `Rider ${i}`, wiki: `Rider ${i}`, popularity: 1 + Math.floor(rnd() ** 3 * 40),
  }));
  const out = assignTiers(raw);
  const min = Math.min(...raw.map((r) => r.popularity));
  const gem = out.find((a) => a.tier === 'eleven');
  assert.equal(gem.popularity, min);
  assert.ok(raw.filter((r) => r.popularity === min).length > 1, 'fixture has a bottom tie group');
  assert.equal(out.filter((a) => a.popularity < gem.popularity).length, 0);
});

test('answers with no wiki page and no popularity do not count against the 80% gate', () => {
  const raw = [...mk(7), { answer: 'Team X' }, { answer: 'Team Y' }, { answer: 'Team Z' }];
  const out = assignTiers(raw);
  for (const n of ['Team X', 'Team Y', 'Team Z']) assert.equal(out.find((a) => a.answer === n).tier, 'purple');
  assert.equal(count(out, 'eleven'), 1);
});

test('keeps input order, does not mutate input', () => {
  const raw = mk(8).reverse();
  const snap = JSON.parse(JSON.stringify(raw));
  const out = assignTiers(raw);
  assert.deepEqual(raw, snap);
  assert.deepEqual(out.map((a) => a.answer), raw.map((a) => a.answer));
  assert.ok(out.every((a) => typeof a.points === 'number' && a.tier));
});

test('oversteer: eleven is excluded before the cap of 2 is applied', () => {
  // Rows 4.. have no wiki, so the eleven is row 3, inside the top 40%.
  // It has the biggest residual, but must not use up one of the 2 oversteer slots.
  const raw = [
    { answer: 'A', wiki: 'A', sitelinks: 5, popularity: 3e6 },
    { answer: 'B', wiki: 'B', sitelinks: 5, popularity: 2.9e6 },
    { answer: 'C', wiki: 'C', sitelinks: 5, popularity: 2.8e6 },
    { answer: 'D', wiki: 'D', sitelinks: 1, popularity: 2.7e6 },
    ...Array.from({ length: 36 }, (_, i) => { const sl = Math.round(95 - i * 2.3); return { answer: `E${String(i).padStart(2, '0')}`, sitelinks: sl, popularity: 1000 * (sl + 1) }; }),
  ];
  const out = assignTiers(raw);
  assert.equal(out[3].tier, 'eleven');
  assert.equal(count(out, 'oversteer'), 2);
  assert.equal(out[0].tier, 'oversteer');
  assert.equal(out[1].tier, 'oversteer');
});
