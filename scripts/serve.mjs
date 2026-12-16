// Zero-dependency static server for local play.
//   node scripts/serve.mjs [--port N] [--host H]     (env: PORT, HOST)
// Binds to 127.0.0.1 by default; use `--host 0.0.0.0` to let friends on your Wi-Fi in.
// Serves only what the game needs: index.html, styles.css, src/, assets/, and
// tests/fixtures/ (for ?fixture=1 locally). Dotfiles and everything else are refused.
import http from 'node:http';
import path from 'node:path';
import { readFile, stat, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_FILES = new Set(['index.html', 'styles.css']);
const ALLOWED_DIRS = ['src', 'assets', 'tests/fixtures'];

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

/** Map a URL pathname to an absolute file path inside the allowlist, or null. */
export function resolveSafe(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return null; }
  if (rel.includes('\0') || rel.includes('\\')) return null;
  const segs = rel.split('/').filter((s) => s !== '');
  if (segs.some((s) => s === '..' || s.startsWith('.'))) return null;
  const clean = segs.join('/') || 'index.html';
  const ok = ALLOWED_FILES.has(clean) || ALLOWED_DIRS.some((d) => clean === d || clean.startsWith(`${d}/`));
  if (!ok) return null;
  const file = path.resolve(ROOT, clean);
  return file.startsWith(ROOT + path.sep) ? file : null;
}

async function insideAllowed(file) {
  const real = await realpath(file);
  const rootReal = await realpath(ROOT);
  const rel = path.relative(rootReal, real).split(path.sep).join('/');
  return !rel.startsWith('..') && (ALLOWED_FILES.has(rel) || ALLOWED_DIRS.some((d) => rel.startsWith(`${d}/`)));
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => {
      if (res.headersSent) return res.end();
      res.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'method not allowed');
      let file;
      try { file = resolveSafe(new URL(req.url, 'http://localhost').pathname); } catch { return send(400, 'bad request'); }
      if (!file) return send(404, 'not found');
      try {
        if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
        if (!(await insideAllowed(file))) return send(404, 'not found');
        send(200, await readFile(file), MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
      } catch {
        send(404, 'not found');
      }
    } catch {
      try { send(500, 'server error'); } catch { /* connection already gone */ }
    }
  });
}

/**
 * Start-up banner lines: the URL to open on this computer, plus Wi-Fi addresses
 * when the server listens on every interface. `ifaces` is os.networkInterfaces().
 */
export function bannerLines(host, port, ifaces = {}) {
  const wildcard = host === '0.0.0.0' || host === '::' || host === '';
  const fmt = (h) => `http://${h.includes(':') ? `[${h}]` : h}:${port}/`;
  const lines = ['ElevenTenths is running.', `  Open on this computer:  ${fmt(wildcard || host === '127.0.0.1' ? 'localhost' : host)}`];
  if (wildcard) {
    const lan = Object.values(ifaces).flat()
      .filter((i) => i && !i.internal && i.family === 'IPv4')
      .map((i) => i.address);
    for (const a of [...new Set(lan)]) lines.push(`  On your network:        ${fmt(a)}`);
    lines.push('  Anyone on this network can reach it. Stop it when you are done.');
  }
  lines.push('  Ctrl+C to stop.');
  return lines;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
  const port = Number(opt('--port') ?? (/^\d+$/.test(argv[0] ?? '') ? argv[0] : undefined) ?? process.env.PORT ?? 5173);
  const host = opt('--host') ?? process.env.HOST ?? '127.0.0.1';
  const server = createServer();
  server.on('clientError', (_e, sock) => { if (sock.writable) sock.end('HTTP/1.1 400 Bad Request\r\n\r\n'); });
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Try: npm start -- --port ${port + 1}`
      : `Could not start the server on ${host}:${port}: ${e.message}`);
    process.exit(1);
  });
  server.listen(port, host, () => console.log(bannerLines(host, port, os.networkInterfaces()).join('\n')));
}
