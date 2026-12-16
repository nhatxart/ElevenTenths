import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RECIPES, RECIPES_BY_GROUP } from '../src/engine/recipes/index.mjs';
import { GROUPS } from '../src/engine/tracks.mjs';
import { makeRng, deriveSeed, hash32 } from '../src/engine/rng.mjs';

test('registry has one entry per group folder', () => {
  assert.deepEqual(Object.keys(RECIPES_BY_GROUP).sort(), [...GROUPS].sort());
  assert.equal(RECIPES.length, Object.values(RECIPES_BY_GROUP).reduce((n, a) => n + a.length, 0));
});

test('every group has >= 10 recipes, >= 3 easy, >= 4 mid and >= 3 deep', () => {
  for (const [g, list] of Object.entries(RECIPES_BY_GROUP)) {
    const n = { easy: 0, mid: 0, deep: 0 };
    for (const r of list) n[r.difficulty] += 1;
    assert.ok(list.length >= 10, `${g}: ${list.length} recipes`);
    assert.ok(n.easy >= 3 && n.mid >= 4 && n.deep >= 3, `${g}: ${JSON.stringify(n)}`);
  }
});

test('recipe ids are unique', () => {
  const ids = RECIPES.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
});

for (const [folder, list] of Object.entries(RECIPES_BY_GROUP)) {
  test(`${folder}: index default-exports an array`, () => assert.ok(Array.isArray(list)));
  for (const r of list) {
    test(`${folder}/${r?.id}: shape`, () => {
      assert.equal(typeof r.id, 'string');
      assert.match(r.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case id');
      assert.ok(GROUPS.includes(r.group), `unknown group ${r.group}`);
      assert.equal(r.group, folder, 'group must match its folder');
      assert.equal(typeof r.series, 'string');
      assert.ok(r.series.length > 0);
      assert.ok(['easy', 'mid', 'deep'].includes(r.difficulty), `difficulty ${r.difficulty}`);
      for (const f of ['params', 'prompt', 'resolve']) assert.equal(typeof r[f], 'function', `${f} must be a function`);
      if (r.minAnswers !== undefined) assert.ok(Number.isInteger(r.minAnswers) && r.minAnswers >= 1);
      if (r.explain !== undefined) assert.equal(typeof r.explain, 'function');
    });
    test(`${folder}/${r?.id}: prompt for 3 seeds (no network)`, () => {
      for (let i = 0; i < 3; i++) {
        const p = r.params(makeRng(deriveSeed(hash32(r.id), i)));
        const s = r.prompt(p);
        assert.equal(typeof s, 'string');
        assert.ok(s.trim().length > 5);
        assert.ok(s.startsWith('Name '), `prompt should start with "Name ": ${s}`);
      }
    });
  }
}
