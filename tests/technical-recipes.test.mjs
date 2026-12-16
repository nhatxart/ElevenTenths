import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aliasesFor } from '../src/engine/recipes/technical/tech-piston-engine-layout.mjs';
import { rename, derivedAliases } from '../src/engine/recipes/technical/tech-f1-engine-model.mjs';
import { decodeEntities, buildAnswers, nameAliases } from '../src/engine/recipes/technical/_constructors.mjs';
import { CLASSIC_YEARS } from '../src/engine/recipes/technical/tech-f1-constructor-season-classic.mjs';
import { MODERN_YEARS } from '../src/engine/recipes/technical/tech-f1-constructor-season.mjs';
import { spellVariant } from '../src/engine/recipes/technical/_helpers.mjs';
import RECIPES from '../src/engine/recipes/technical/index.mjs';
import { resolveCandidate } from '../src/engine/challenge.mjs';
import { judge } from '../src/engine/match.mjs';
import { makeSources } from '../src/engine/sources.mjs';

// Live snapshots (2026-12-13) of the Wikipedia categories and Jolpica tables the recipes read.
// Test fixtures only: the recipes themselves still resolve live.
const CATS = JSON.parse(readFileSync(new URL('./fixtures/technical-categories.json', import.meta.url)));
const JOLPICA = JSON.parse(readFileSync(new URL('./fixtures/jolpica-constructors.json', import.meta.url)));
const { titleFromUrl } = makeSources({ fetch: async () => { throw new Error('offline'); }, env: 'node' }).wiki;

function fixtureSrc({ onCategory } = {}) {
  return {
    async jolpica(path) {
      const year = /^(\d{4})\/constructors$/.exec(path)?.[1];
      if (!year || !JOLPICA[year]) throw new Error(`no fixture for ${path}`);
      return { ConstructorTable: { Constructors: JOLPICA[year] } };
    },
    wiki: {
      titleFromUrl,
      async categoryMembers(cat) { onCategory?.(cat); return CATS[cat] ?? []; },
      async pageviews(titles) { return new Map([...titles].map((t) => [t, t.length])); },
      async summaries(titles) { return new Map([...titles].map((t) => [t, `${t} is a thing.`])); },
    },
  };
}

const byId = (id) => RECIPES.find((r) => r.id === id);
async function round(id, params = {}) {
  const { answers } = await resolveCandidate({ recipe: byId(id), params }, fixtureSrc());
  return { answers };
}
const creditedWiki = (r, input) => { const j = judge(r, input); return j.ok ? j.answer.wiki : null; };

test('every technical recipe opts out of surname aliases', () => {
  for (const r of RECIPES) assert.equal(r.surnameAliases, false, r.id);
});

test('engine model: V8 / Cosworth inputs go to the right page, no ambiguous aliases', async () => {
  const r = await round('tech-f1-engine-model');
  assert.equal(creditedWiki(r, 'Mercedes V8'), 'Mercedes-Benz FO engine');
  assert.equal(creditedWiki(r, 'Mercedes V6'), 'Mercedes V6 hybrid Formula One power unit');
  for (const x of ['Cosworth V8', 'Cosworth', 'Ford Cosworth', 'Ford-Cosworth DFV']) assert.equal(creditedWiki(r, x), 'Cosworth DFV', x);
  assert.equal(creditedWiki(r, 'Cosworth CR'), 'Cosworth CR');
  assert.equal(creditedWiki(r, 'Honda V6'), 'Honda V6 hybrid Formula One power unit');
  assert.equal(creditedWiki(r, 'Renault turbo'), 'Renault EF-Type engine');
  assert.equal(creditedWiki(r, 'Judd V8'), null); // CV and EV are both Judd V8s
  assert.equal(creditedWiki(r, 'Honda RA'), null);
  assert.equal(creditedWiki(r, 'Judd EV'), 'Judd EV');
});

test('engine model rename keeps V12 and V10 distinct and splits slash titles', () => {
  assert.equal(rename('Ferrari V12 F1 engine'), 'Ferrari V12');
  assert.equal(rename('Ferrari V10 engine'), 'Ferrari V10');
  assert.equal(rename('Yamaha F1 engine'), 'Yamaha F1');
  assert.equal(rename('Mercedes V6 hybrid Formula One power unit'), 'Mercedes V6 hybrid');
  assert.ok(!derivedAliases('Ferrari V12 F1 engine').includes('Ferrari V10'));
  assert.deepEqual(derivedAliases('Cosworth JD / VJ engine').sort(), ['Cosworth JD', 'Cosworth JD / VJ engine', 'Cosworth VJ'].sort());
  assert.ok(derivedAliases('BMW E41 / P80 engine').includes('BMW P80'));
});

test('piston layout: straight-twin/three restored, inline 3 not credited to straight-four, bare "engine" rejected', async () => {
  const r = await round('tech-piston-engine-layout');
  for (const x of ['inline 3', 'straight-three', 'Straight three', 'I3', 'inline triple']) assert.equal(creditedWiki(r, x), 'Straight-three engine', x);
  for (const x of ['inline twin', 'parallel twin', 'straight-twin', 'parallel-twin']) assert.equal(creditedWiki(r, x), 'Straight-twin engine', x);
  assert.equal(creditedWiki(r, 'inline 4'), 'Straight-four engine');
  assert.equal(creditedWiki(r, 'V8'), 'V8 engine');
  assert.equal(creditedWiki(r, 'boxer six'), 'Flat-six engine');
  for (const x of ['engine', 'Engine', ' engines ']) assert.equal(judge(r, x).ok, false, x);
  assert.equal(creditedWiki(r, 'H engine'), 'H engine');
  assert.ok(!r.answers.some((a) => /wankel/i.test(a.answer) || a.aliases.some((x) => /wankel/i.test(x))));
  for (const a of r.answers) assert.ok(a.aliases.every((x) => x.replace(/[^A-Za-z0-9]/g, '').length >= 2), a.answer);
  assert.ok(r.answers.every((a) => !['Engine block', 'Hemi-head', 'Jenbacher J624', 'Headless engine'].includes(a.wiki)));
});

test('piston layout aliases', () => {
  const a = aliasesFor('Flat-six engine');
  for (const x of ['Flat-six', 'flat 6', 'boxer six']) assert.ok(a.includes(x), x);
});

test('resolve fetches its categories in parallel (braking 5, safety 4, piston 3)', async () => {
  for (const [id, n] of [['tech-braking-term', 5], ['tech-motorsport-safety-device', 4], ['tech-piston-engine-layout', 3]]) {
    let started = 0;
    const gate = Promise.withResolvers();
    const src = fixtureSrc();
    src.wiki.categoryMembers = async (cat) => { started += 1; await gate.promise; return CATS[cat] ?? []; };
    const p = byId(id).resolve({}, src);
    await new Promise((res) => setImmediate(res));
    assert.equal(started, n, id); // all calls issued before any returned
    gate.resolve();
    await p;
  }
});

test('vehicle dynamics: Grip and body roll accepted', async () => {
  const r = await round('tech-vehicle-dynamics-concept');
  assert.equal(creditedWiki(r, 'Grip'), 'Road-holding');
  assert.equal(creditedWiki(r, 'body roll'), 'Body roll');
  assert.equal(creditedWiki(r, 'oversteer'), 'Understeer and oversteer');
});

test('aero and safety: no aliases to the wrong page, ground-effect aliases', async () => {
  const aero = await round('tech-aero-device');
  assert.notEqual(creditedWiki(aero, 'Splitter'), 'Diffuser (automotive)');
  for (const x of ['Venturi', 'Skirts', 'sliding skirts']) assert.equal(creditedWiki(aero, x), 'Ground effect (cars)', x);
  const safety = await round('tech-motorsport-safety-device');
  assert.notEqual(creditedWiki(safety, 'Aeroscreen'), 'Halo (safety device)');
  assert.equal(creditedWiki(safety, 'Halo'), 'Halo (safety device)');
});

test('constructor seasons: every listed year has at least 10 answers (fixture snapshot)', async () => {
  for (const [id, years] of [['tech-f1-constructor-season-classic', CLASSIC_YEARS], ['tech-f1-constructor-season-modern', MODERN_YEARS]]) {
    for (const year of years) {
      const answers = await byId(id).resolve({ year }, fixtureSrc());
      assert.ok(answers.length >= 10, `${id} ${year}: ${answers.length} answers`);
    }
  }
});

test('constructor seasons: short team names accepted, merged Lotus shown as the team (fixture snapshot)', async () => {
  const at = async (id, year) => ({ answers: await byId(id).resolve({ year }, fixtureSrc()) });
  const classic = 'tech-f1-constructor-season-classic';
  const modern = 'tech-f1-constructor-season-modern';
  for (const year of [1958, 1963, 1970, 1972, 1975, 1977, 1979]) assert.equal(creditedWiki(await at(classic, year), 'Lotus'), 'Team Lotus', `Lotus ${year}`);
  for (const year of [1982, 1986, 1990, 1993]) assert.equal(creditedWiki(await at(modern, year), 'Lotus'), 'Team Lotus', `Lotus ${year}`);
  assert.equal(creditedWiki(await at(classic, 1975), 'Hill'), 'Embassy Hill');
  const y2008 = await at(modern, 2008);
  assert.equal(creditedWiki(y2008, 'Aguri'), 'Super Aguri F1');
  assert.equal(creditedWiki(y2008, 'Sauber'), 'BMW in Formula One');
  const lotus63 = (await at(classic, 1963)).answers.find((a) => a.wiki === 'Team Lotus');
  assert.equal(lotus63.answer, 'Team Lotus');
  assert.ok(lotus63.aliases.includes('Lotus-Borgward') && lotus63.aliases.includes('Lotus'));
  assert.equal((await at(classic, 1961)).answers.find((a) => a.wiki === 'Team Lotus').answer, 'Lotus');
});

test('constructor helpers: entities, aliases and merging by wiki page', () => {
  assert.equal(decodeEntities('Lotus-Pratt &amp; Whitney'), 'Lotus-Pratt & Whitney');
  assert.ok(nameAliases('Haas F1 Team').includes('Haas'));
  assert.ok(nameAliases('Lotus F1').includes('Lotus'));
  assert.ok(nameAliases('Cooper-Climax').includes('Cooper'));
  assert.ok(!nameAliases('Tec-Mec').includes('Tec'));
  assert.deepEqual(nameAliases('RB F1 Team'), []); // no 2-letter "RB"
  const out = buildAnswers([
    { id: 'cooper-climax', name: 'Cooper-Climax', wiki: 'Cooper Car Company' },
    { id: 'cooper-ford', name: 'Cooper-Ford', wiki: 'Cooper Car Company' },
    { id: 'alfa', name: 'Alfa Romeo', wiki: 'Alfa Romeo in Formula One' },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].answer, 'Cooper');
  assert.ok(out[0].aliases.includes('Cooper-Ford') && out[0].aliases.includes('Cooper-Climax'));
  assert.ok(out[1].aliases.includes('Alfa'));
});

test('tire/tyre spelling variants', () => {
  assert.equal(spellVariant('Tyre wall'), 'Tire wall');
  assert.equal(spellVariant('Snow tire'), 'Snow tyre');
  assert.equal(spellVariant('Disc brake'), undefined);
});

test('tyre type: motorsport tyres only, intermediates accepted (fixture snapshot)', async () => {
  const r = await round('tech-tyre-type');
  const wikis = r.answers.map((a) => a.wiki);
  for (const w of ['Aircraft tire', 'Bicycle tire', 'Orange oil tires', 'Tubular tyre', 'Whitewall tire', 'Paddle tire']) assert.ok(!wikis.includes(w), w);
  for (const w of ['Racing slick', 'Rain tyre', 'Radial tire', 'Cross ply tyre', 'Run-flat tire']) assert.ok(wikis.includes(w), w);
  assert.ok(r.answers.length >= 8 && r.answers.length <= 12, `${r.answers.length} answers`);
  for (const x of ['intermediate', 'inters', 'Intermediate tyre']) assert.equal(creditedWiki(r, x), 'Rain tyre', x);
  assert.equal(creditedWiki(r, 'slick'), 'Racing slick');
});

test('piston layout: rotary (rotating-cylinder page) credited, wankel never', async () => {
  const r = await round('tech-piston-engine-layout');
  assert.equal(creditedWiki(r, 'rotary'), 'Rotary engine');
  assert.equal(creditedWiki(r, 'Rotary engine'), 'Rotary engine');
  for (const x of ['wankel', 'Wankel engine', 'wankel rotary']) assert.equal(judge(r, x).ok, false, x);
  // Even if the Wankel page joined a fetched category, it is denied.
  const src = fixtureSrc();
  const base = src.wiki.categoryMembers;
  src.wiki.categoryMembers = async (cat) => [...(await base(cat)), 'Wankel engine'];
  const answers = await byId('tech-piston-engine-layout').resolve({}, src);
  assert.ok(!answers.some((a) => a.wiki === 'Wankel engine'));
});

test('difficulty balance: group minimums hold and lists never outnumber engineering recipes', () => {
  const LISTS = new Set(['tech-f1-engine-manufacturer', 'tech-f1-engine-model', 'tech-f1-constructor-season-modern', 'tech-f1-constructor-season-classic']);
  const MIN = { easy: 3, mid: 4, deep: 3 };
  for (const d of ['easy', 'mid', 'deep']) {
    const at = RECIPES.filter((r) => r.difficulty === d);
    const lists = at.filter((r) => LISTS.has(r.id)).length;
    assert.ok(at.length >= MIN[d], `${d}: ${at.length} recipes`);
    assert.ok(at.length - lists >= lists, `${d}: ${at.length - lists} engineering vs ${lists} lists`);
  }
  // Plausibility: newcomer-level prompts stay easy.
  for (const id of ['tech-aero-device', 'tech-motorsport-safety-device', 'tech-piston-engine-layout']) assert.equal(byId(id).difficulty, 'easy', id);
});
