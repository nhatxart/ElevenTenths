// Renders every tier sting + jingle offline in headless Chromium and checks levels.
// Usage: node scripts/audio-check.mjs [--wav]   (WAVs go to output/audio/)
import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const writeWav = process.argv.includes('--wav');
async function loadPlaywright() {
  try { return await import('playwright'); } catch {}
  const { createRequire } = await import('node:module');
  const { execSync } = await import('node:child_process');
  const g = execSync('npm root -g').toString().trim();
  return createRequire(path.join(g, 'x.js'))('playwright');
}
const { chromium } = await loadPlaywright();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/') { res.setHeader('content-type', 'text/html'); return res.end('<!doctype html><title>a</title>'); }
  try {
    const file = path.join(root, path.normalize(url.pathname));
    if (!file.startsWith(root)) throw new Error('out');
    res.setHeader('content-type', file.endsWith('.mjs') ? 'text/javascript' : 'text/plain');
    res.end(await readFile(file));
  } catch { res.statusCode = 404; res.end('nf'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
let failed = false;
try {
  const page = await browser.newPage();
  await page.goto(base + '/');
  const out = await page.evaluate(async (base) => {
    const m = await import(base + '/src/ui/audio.mjs');
    const items = [];
    const stat = (name, data) => {
      let peak = 0; let last = 0;
      for (let i = 0; i < data.length; i++) { const a = Math.abs(data[i]); if (a > peak) peak = a; if (a > 0.01) last = i; }
      return { name, peak, dur: last / 22050, samples: Array.from(data) };
    };
    for (const id of m.TIER_IDS) items.push(stat('tier:' + id, await m.renderSting(id)));
    for (const j of ['start', 'finish']) items.push(stat('jingle:' + j, await m.renderJingle(j)));
    items.push(stat('tick:5', await m.renderTick(5)), stat('tick:2', await m.renderTick(2)));
    items.push(stat('engine:0', await m.renderEngine(0)), stat('engine:1', await m.renderEngine(1)));
    const silentTick = stat('tick:9', await m.renderTick(9));

    // createAudio gating with a fake AudioContext that records node creation.
    let created = 0; let muteGain = null;
    class FakeCtx {
      constructor() { created++; this.currentTime = 0; this.state = 'running'; this.destination = {}; this.sampleRate = 44100; }
      resume() {}
      createGain() { const g = { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(v) { g.target = v; }, cancelScheduledValues() {} }, connect() {}, target: null }; muteGain = muteGain || g; return g; }
      createOscillator() { created++; return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, value: 0 }, connect() {}, start() {}, stop() {} }; }
      createBuffer(c, l) { return { getChannelData: () => new Float32Array(l) }; }
      createBufferSource() { created++; return { connect() {}, start() {}, stop() {} }; }
      createBiquadFilter() { return { frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, Q: { value: 0 }, connect() {} }; }
    }
    const a = m.createAudio({ AudioContextClass: FakeCtx });
    a.tier('eleven'); a.jingle('start'); a.tick(2); a.engine(0.5); a.stopEngine();
    const beforeUnlock = created;
    a.unlock();
    const afterUnlock = created; // context creation only
    a.setMuted(true);
    a.tier('eleven'); a.jingle('finish'); a.tick(2); a.engine(1);
    const mutedNodes = created - afterUnlock;
    const mutedFlag = a.muted;
    a.setMuted(false);
    a.tier('yellow');
    const unmutedNodes = created - afterUnlock;
    return { items, silentTick: silentTick.peak, beforeUnlock, mutedNodes, mutedFlag, unmutedNodes, unmutedFlag: a.muted };
  }, base);

  console.log('name'.padEnd(18), 'peak'.padStart(7), 'length(s)'.padStart(10), 'status');
  for (const it of out.items) {
    const ok = it.peak < 1.0 && it.peak > 0.05 && it.peak <= 0.6 + 1e-9 && (!it.name.startsWith('jingle:start') || it.dur <= 4);
    if (!ok) failed = true;
    console.log(it.name.padEnd(18), it.peak.toFixed(3).padStart(7), it.dur.toFixed(2).padStart(10), ok ? 'ok' : 'FAIL');
    if (writeWav) {
      const n = it.samples.length; const buf = Buffer.alloc(44 + n * 2);
      buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
      buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(22050, 24); buf.writeUInt32LE(44100, 28);
      buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
      it.samples.forEach((s, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
      await mkdir(path.join(root, 'output/audio'), { recursive: true });
      await writeFile(path.join(root, 'output/audio', it.name.replace(':', '-') + '.wav'), buf);
    }
  }
  const gate = [
    ['tick outside 1..5 is silent', out.silentTick < 1e-6],
    ['nothing created before unlock()', out.beforeUnlock === 0],
    ['muted plays nothing', out.mutedNodes === 0 && out.mutedFlag === true],
    ['unmuted plays again', out.unmutedNodes > 0 && out.unmutedFlag === false],
  ];
  for (const [n, ok] of gate) { if (!ok) failed = true; console.log(n.padEnd(32), ok ? 'ok' : 'FAIL'); }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? 'AUDIO CHECK FAILED' : 'AUDIO CHECK PASSED');
process.exit(failed ? 1 : 0);
