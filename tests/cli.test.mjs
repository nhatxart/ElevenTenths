import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { TIER_INDEX } from '../src/engine/index.mjs';

const CODE = 'c1.abc.7.111.3.0'; // 3 rounds, untimed

function run(args, input = '', env = {}, delay = 0) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['cli/play.mjs', ...args], { env: { ...process.env, ELEVENTENTHS_FAKE: '1', ...env } });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', (status) => resolve({ status, events: out.split('\n').filter(Boolean).map((l) => JSON.parse(l)) }));
    if (delay) setTimeout(() => p.stdin.end(input), delay);
    else p.stdin.end(input);
  });
}

test('json game: one right answer, passes, wrong attempts', async () => {
  const { status, events } = await run(['--json', '--code', CODE, '--name', 'Tester'], 'Fake Alpha0\n\n\n');
  assert.equal(status, 0);
  assert.equal(events[0].type, 'start');
  assert.equal(events[0].rounds, 3);
  const reveals = events.filter((e) => e.type === 'reveal');
  assert.equal(reveals.length, 3);
  assert.equal(reveals[0].answer, 'Fake Alpha0');
  assert.ok(reveals[0].points > 0);
  assert.ok(reveals[0].sample && typeof reveals[0].sample === 'object');
  const result = events.at(-1);
  assert.equal(result.type, 'result');
  assert.deepEqual(result.tiers, [TIER_INDEX[reveals[0].tier], 0, 0]);
  assert.equal(result.score, reveals[0].points);
  assert.match(result.resultCode, new RegExp(`^${CODE.replace(/\./g, '\\.')}~`));
  assert.match(result.share, /#r=/);
});

test('three wrong attempts then reveal', async () => {
  const { events } = await run(['--json', '--code', CODE], 'zzzzqq\nxxxxww\nvvvvuu\n\n\n');
  const rej = events.filter((e) => e.type === 'rejected');
  assert.deepEqual(rej.map((r) => r.attemptsLeft), [2, 1, 0]);
  assert.equal(events.filter((e) => e.type === 'reveal')[0].points, 0);
});

test('bad code', async () => {
  const { status, events } = await run(['--json', '--code', 'nope']);
  assert.equal(status, 2);
  assert.deepEqual(events, [{ type: 'error', kind: 'badcode' }]);
});

test('json mode has no timer even for a timed code', async () => {
  // timer 15 s scaled to 150 ms; stdin arrives after 700 ms and must still count.
  const { status, events } = await run(['--json', '--code', 'c1.abc.7.111.3.15', '--name', 'T'], 'Fake Alpha0\n\n\n', { ELEVENTENTHS_TIMER_SCALE: '0.01' }, 700);
  assert.equal(status, 0);
  const first = events.find((e) => e.type === 'reveal');
  assert.equal(first.answer, 'Fake Alpha0');
});

test('flags without a value are errors', async () => {
  for (const f of ['--code', '--name']) {
    const { status, events } = await run(['--json', f]);
    assert.equal(status, 2);
    assert.equal(events[0].type, 'error');
  }
});
