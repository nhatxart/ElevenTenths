import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import { mkdtemp, symlink, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolveSafe, createServer, ROOT } from '../scripts/serve.mjs';

test('resolveSafe allows the deployed set plus fixtures', () => {
  for (const p of ['/', '/index.html', '/styles.css', '/src/ui/app.mjs', '/assets/fonts/vt323-latin-400-normal.woff2', '/tests/fixtures/ui-fixture.mjs']) {
    assert.ok(resolveSafe(p), p);
  }
});

test('resolveSafe rejects traversal, encoded forms and NUL', () => {
  for (const p of ['/src/../package.json', '/%2e%2e/package.json', '/src/%2e%2e/%2e%2e/etc/passwd', '/..%2f..%2fetc/passwd', '/src/..%5c..%5cx', '/%00', '/src/a%00.mjs', '/%', '/%zz']) {
    assert.equal(resolveSafe(p), null, p);
  }
});

test('resolveSafe rejects dotfiles and non-allowlisted paths', () => {
  for (const p of ['/.git/config', '/.superpowers/x', '/.claude/settings.json', '/src/.hidden', '/assets/.env', '/%2egit/config',
    '/package.json', '/LICENSE', '/README.md', '/cli/play.mjs', '/scripts/serve.mjs', '/docs/x', '/tests/serve.test.mjs', '/tests/other/x']) {
    assert.equal(resolveSafe(p), null, p);
  }
});

async function withServer(fn, opts) {
  const server = createServer(opts);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try { await fn(server.address().port); } finally { await new Promise((r) => server.close(r)); }
}
const raw = (port, text) => new Promise((resolve, reject) => {
  const s = net.connect(port, '127.0.0.1', () => s.write(text));
  let data = '';
  s.on('data', (d) => { data += d; });
  s.on('close', () => resolve(data));
  s.on('error', reject);
  setTimeout(() => s.destroy(), 1000);
});

test('server serves files with right MIME and survives a malformed request', async () => {
  await withServer(async (port) => {
    const base = `http://127.0.0.1:${port}`;
    const r = await fetch(`${base}/`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /text\/html/);
    assert.match((await fetch(`${base}/src/ui/app.mjs`)).headers.get('content-type'), /javascript/);
    assert.equal((await fetch(`${base}/assets/fonts/vt323-latin-400-normal.woff2`)).headers.get('content-type'), 'font/woff2');
    assert.equal((await fetch(`${base}/.git/config`)).status, 404);
    assert.equal((await fetch(`${base}/package.json`)).status, 404);
    const bad = await raw(port, 'GET //[ HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n');
    assert.match(bad, /^HTTP\/1\.1 (400|500)/);
    assert.equal((await fetch(`${base}/styles.css`)).status, 200, 'still alive');
  });
});

test('symlink escaping the allowed roots is refused', async () => {
  const dir = await mkdtemp(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'zz-'));
  const link = path.join(dir, 'link');
  try {
    await symlink('/etc', link);
    await withServer(async (port) => {
      const rel = path.relative(ROOT, link).split(path.sep).join('/');
      assert.equal((await fetch(`http://127.0.0.1:${port}/${rel}/passwd`)).status, 404);
    });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('banner prints a clear URL, and LAN addresses when listening on every interface', async () => {
  const { bannerLines } = await import('../scripts/serve.mjs');
  const local = bannerLines('127.0.0.1', 5173).join('\n');
  assert.match(local, /http:\/\/localhost:5173\//);
  assert.doesNotMatch(local, /network/);
  const ifaces = {
    lo: [{ address: '127.0.0.1', family: 'IPv4', internal: true }],
    wlan0: [{ address: '192.168.1.20', family: 'IPv4', internal: false }, { address: 'fe80::1', family: 'IPv6', internal: false }],
  };
  const lan = bannerLines('0.0.0.0', 8080, ifaces).join('\n');
  assert.match(lan, /this computer:\s+http:\/\/localhost:8080\//);
  assert.match(lan, /On your network:\s+http:\/\/192\.168\.1\.20:8080\//);
  assert.doesNotMatch(lan, /127\.0\.0\.1|fe80/);
  assert.match(bannerLines('::1', 1).join('\n'), /http:\/\/\[::1\]:1\//);
});
