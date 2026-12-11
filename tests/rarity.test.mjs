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

test('all unranked: everything purple, no eleven', () => {
  const out = assignTiers([{ answer: 'a' }, { answer: 'b' }]);
  assert.deepEqual(out.map((a) => a.tier), ['purple', 'purple']);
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

test('ties are ordered deterministically by answer', () => {
  const raw = ['d', 'b', 'a', 'c', 'e', 'f', 'g', 'h'].map((answer) => ({ answer, wiki: answer, popularity: 5 }));
  const a = assignTiers(raw);
  const b = assignTiers([...raw].reverse());
  const m = (out) => Object.fromEntries(out.map((x) => [x.answer, x.tier]));
  assert.deepEqual(m(a), m(b));
  assert.equal(m(a).a, 'yellow');
  assert.equal(m(a).h, 'eleven');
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
