import test from 'node:test';
import assert from 'node:assert/strict';
import { aliasesFor, LAYOUT, EXCLUDE as LAYOUT_EXCLUDE } from '../src/engine/recipes/technical/tech-piston-engine-layout.mjs';
import { rename, derivedAliases } from '../src/engine/recipes/technical/tech-f1-engine-model.mjs';
import { DENY, EQUIP_RE } from '../src/engine/recipes/technical/tech-motorsport-safety-device.mjs';
import { EXCLUDE as BRAKE_EXCLUDE } from '../src/engine/recipes/technical/tech-braking-term.mjs';
import { EXCLUDE as MANUF_EXCLUDE } from '../src/engine/recipes/technical/tech-f1-engine-manufacturer.mjs';
import { AERO_RE } from '../src/engine/recipes/technical/tech-aero-device.mjs';
import { TYPE_RE, EXCLUDE as TYRE_EXCLUDE } from '../src/engine/recipes/technical/tech-tyre-type.mjs';
import { decodeEntities, buildAnswers, nameAliases } from '../src/engine/recipes/technical/_constructors.mjs';
import { spellVariant } from '../src/engine/recipes/technical/_helpers.mjs';
import RECIPES from '../src/engine/recipes/technical/index.mjs';

test('every technical recipe opts out of surname aliases', () => {
  for (const r of RECIPES) assert.equal(r.surnameAliases, false, r.id);
});

test('piston layout: aliases, no one-letter aliases, layout filter', () => {
  const a = aliasesFor('Flat-six engine');
  for (const x of ['Flat-six', 'flat 6', 'boxer six']) assert.ok(a.includes(x), x);
  assert.ok(aliasesFor('Straight-four engine').includes('inline 4'));
  assert.ok(aliasesFor('V8 engine').includes('V8'));
  for (const t of ['H engine', 'U engine', 'W engine', 'X engine', 'Single-cylinder engine', 'Flat-six engine', 'VR6 engine']) {
    assert.ok(aliasesFor(t).every((x) => x.replace(/[^A-Za-z0-9]/g, '').length >= 2), t);
  }
  assert.ok(!aliasesFor('Rotary engine').some((x) => /wankel/i.test(x)));
  assert.ok(LAYOUT.test('Single-cylinder engine') && LAYOUT.test('V12 engine') && LAYOUT.test('Flat-eight engine'));
  assert.ok(!LAYOUT.test('Engine block') && !LAYOUT.test('Hemi-head') && !LAYOUT.test('Wankel engine'));
  assert.ok(LAYOUT_EXCLUDE.has('Jenbacher J624'));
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

test('exclusion filters', () => {
  for (const t of ['Zero car', 'Safety in Formula One', '1955 Le Mans disaster']) assert.ok(DENY.has(t));
  assert.ok(EQUIP_RE.test('Roll cage') && EQUIP_RE.test('Five-point harness') && EQUIP_RE.test('Run-off area'));
  assert.ok(!EQUIP_RE.test('Pit stop') && !EQUIP_RE.test('Rookie stripes'));
  for (const t of ['Air brake (road vehicle)', 'Exhaust brake', 'DOT 4', 'Brake (roller coaster)']) assert.ok(BRAKE_EXCLUDE.has(t));
  assert.ok(MANUF_EXCLUDE.has('GM Performance Power Units') && !MANUF_EXCLUDE.has('Borgward') && !MANUF_EXCLUDE.has('Acer (engine)'));
  assert.ok(AERO_RE.test('Drag reduction system') && AERO_RE.test('Gurney flap') && !AERO_RE.test('Pit stop'));
  assert.ok(TYPE_RE.test('Rain tyre') && TYPE_RE.test('Racing slick') && !TYPE_RE.test('Tire manufacturing'));
  assert.ok(TYRE_EXCLUDE.has('Falken Tire'));
});

test('constructor helpers: entities, aliases and merging by wiki page', () => {
  assert.equal(decodeEntities('Lotus-Pratt &amp; Whitney'), 'Lotus-Pratt & Whitney');
  assert.ok(nameAliases('Haas F1 Team').includes('Haas'));
  assert.ok(nameAliases('Lotus F1').includes('Lotus'));
  assert.ok(nameAliases('Cooper-Climax').includes('Cooper'));
  assert.ok(!nameAliases('Tec-Mec').includes('Tec'));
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
