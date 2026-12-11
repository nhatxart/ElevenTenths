import test from 'node:test';
import assert from 'node:assert/strict';
import { measureText, drawText, normalizeText, FONT_CHARS } from '../src/ui/render/font.mjs';
import { SPRITES, spriteRows, seriesClass, CAR_CLASSES } from '../src/ui/render/sprites.mjs';
import { TRACK_ART, pointAt } from '../src/ui/render/tracks-art.mjs';
import { buildRoad, BLOCK } from '../src/ui/render/road.mjs';
import { PAL, TIER_COLOR } from '../src/ui/render/palette.mjs';
import { TRACKS } from '../src/engine/tracks.mjs';
import { TIERS } from '../src/engine/tiers.mjs';

test('palette has 16 colours and an accent per tier', () => {
  assert.equal(PAL.length, 16);
  for (const t of TIERS) assert.ok(Number.isInteger(TIER_COLOR[t.id]));
});

test('font covers A-Z, 0-9 and measures 6 px per glyph', () => {
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:-+/!?') assert.ok(FONT_CHARS.includes(c), c);
  assert.equal(measureText(''), 0);
  assert.equal(measureText('S3/7'), 23);
  assert.equal(measureText('Pérez', 2), 58);
  assert.deepEqual(normalizeText('é'), ['E']);
  const rects = [];
  const ctx = { fillRect: (...a) => rects.push(a), set fillStyle(v) {} };
  assert.equal(drawText(ctx, 'I', 0, 0, 8), 5);
  assert.ok(rects.length > 0 && rects.every(([x, y]) => x >= 0 && x < 5 && y >= 0 && y < 7));
});

test('sprites are rectangular and use palette or livery characters only', () => {
  for (const [name, def] of Object.entries(SPRITES)) {
    const rows = spriteRows(def);
    for (const r of rows) {
      assert.equal(r.length, rows[0].length, name);
      assert.match(r, /^[0-9a-fpsl.]+$/, name);
    }
  }
});

test('series map to car classes; unknown falls back to open-wheel', () => {
  assert.equal(seriesClass('F1'), 'open-wheel');
  assert.equal(seriesClass('Le Mans'), 'prototype');
  assert.equal(seriesClass('GTWC'), 'gt');
  assert.equal(seriesClass('btcc'), 'touring');
  assert.equal(seriesClass('MotoGP'), 'bike');
  assert.equal(seriesClass('Dakar'), 'rally');
  assert.equal(seriesClass('Formula E'), 'open-wheel');
  assert.equal(seriesClass(undefined), 'open-wheel');
  for (const c of CAR_CLASSES) assert.ok(SPRITES[c], c);
});

test('every track has a normalised outline and a road with curves', () => {
  for (const t of TRACKS) {
    const art = TRACK_ART[t.id];
    assert.ok(art, t.id);
    for (const [x, y] of art.outline) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, t.id);
    assert.deepEqual(pointAt(art.outline, 0), art.outline[0]);
    const road = buildRoad(t.id, art, 7);
    assert.equal(road.blocks.length, 7);
    assert.equal(road.blocks[0].length, BLOCK);
    assert.ok(road.blocks.flat().some((s) => Math.abs(s.curve) > 1), `${t.id} has corners`);
  }
});
