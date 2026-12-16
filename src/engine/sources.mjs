// Single fetch layer for live sources. `fetch` is always injected.
const DEFAULT_UA = 'ElevenTenths/0.1 (+https://github.com/nhatxart/ElevenTenths)';

export class SourceError extends Error {
  constructor(message, { source, url, status } = {}) {
    super(message);
    this.name = 'SourceError';
    this.source = source;
    this.url = url;
    this.status = status;
  }
}

export function titleFromUrl(url) {
  const m = /\/wiki\/([^?#]+)/.exec(String(url));
  let t = m ? m[1] : String(url);
  try { t = decodeURIComponent(t); } catch { /* keep raw */ }
  return t.replace(/_/g, ' ');
}

function sourceOf(url) {
  let h = '';
  try { h = new URL(url).hostname; } catch { /* ignore */ }
  if (h.endsWith('jolpi.ca')) return 'jolpica';
  if (h.endsWith('openf1.org')) return 'openf1';
  if (h.endsWith('wikidata.org')) return 'wikidata';
  if (h.endsWith('wikipedia.org')) return 'wikipedia';
  if (h.endsWith('wikimedia.org')) return 'wikimedia';
  return 'wikimedia';
}
const isWikimedia = u => ['wikidata', 'wikipedia', 'wikimedia'].includes(sourceOf(u));
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const sp = s => String(s).replace(/_/g, ' ');

// Per-host politeness: max concurrent requests and minimum gap between request starts.
export const DEFAULT_LIMITS = {
  'api.jolpi.ca': { concurrency: 1, gapMs: 250 },
  'api.openf1.org': { concurrency: 2, gapMs: 150 },
  'query.wikidata.org': { concurrency: 2, gapMs: 0 },
  'en.wikipedia.org': { concurrency: 4, gapMs: 100 },
  'wikimedia.org': { concurrency: 4, gapMs: 0 },
  default: { concurrency: 4, gapMs: 0 },
};
const RETRY_AFTER_CAP_MS = 5000;
const BACKOFF_429_MS = [1000, 2000];
// Retry-After: delta-seconds or an HTTP date. Returns ms, or null if unusable.
function parseRetryAfter(v) {
  const n = Number(v);
  if (Number.isFinite(n)) return n >= 0 ? n * 1000 : null;
  const d = Date.parse(v);
  return Number.isFinite(d) ? Math.max(0, d - Date.now()) : null;
}
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function makeSources({ fetch, env, timeoutMs = 8000, userAgent = DEFAULT_UA, limits, sleep = realSleep } = {}) {
  env ??= typeof window !== 'undefined' ? 'browser' : 'node';
  const lims = { ...DEFAULT_LIMITS, ...(limits || {}) };
  const hosts = new Map(); // limit key -> { active, nextStart, q }

  function limitKey(url) {
    let h = '';
    try { h = new URL(url).hostname; } catch { /* ignore */ }
    if (lims[h]) return h;
    const k = Object.keys(lims).find((x) => x !== 'default' && h.endsWith('.' + x));
    return k ?? 'default';
  }

  function stateFor(url) {
    const key = limitKey(url);
    let st = hosts.get(key);
    if (!st) hosts.set(key, (st = { active: 0, nextStart: 0, q: [], key }));
    return st;
  }

  // Resolves once a request slot is free and its start time has come; returns a release fn.
  // Waiters are served FIFO: a released slot is handed straight to the next in line.
  // `skipWait` is for a retry that already slept its own back-off.
  async function acquire(url, { skipWait = false } = {}) {
    const st = stateFor(url);
    const lim = { ...DEFAULT_LIMITS.default, ...lims[st.key] };
    if (st.active < Math.max(1, lim.concurrency)) st.active += 1;
    else await new Promise((r) => st.q.push(r)); // slot is transferred by release()
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      const next = st.q.shift();
      if (next) next(); else st.active -= 1;
    };
    const now = Date.now();
    const startAt = skipWait ? now : Math.max(now, st.nextStart);
    st.nextStart = Math.max(st.nextStart, startAt + (lim.gapMs || 0));
    try {
      if (startAt > now) await sleep(startAt - now);
    } catch (e) { release(); throw e; }
    return release;
  }

  function headersFor(url, extra) {
    const h = { ...(extra || {}) };
    if (env === 'node') h['User-Agent'] = userAgent;
    else if (isWikimedia(url)) h['Api-User-Agent'] = userAgent;
    return h;
  }

  async function attempt(url, headers) {
    const source = sourceOf(url);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(url, { headers, signal: ctl.signal });
    } catch (e) {
      clearTimeout(timer);
      const t = ctl.signal.aborted;
      throw Object.assign(new SourceError(t ? `timeout: ${url}` : `network error: ${e?.message ?? e}`, { source, url }), { retryable: true });
    }
    try {
      if (!res.ok) {
        const err = Object.assign(new SourceError(`HTTP ${res.status}: ${url}`, { source, url, status: res.status }),
          { retryable: res.status === 429 || res.status >= 500 });
        if (res.status === 429) {
          const raw = res.headers?.get?.('retry-after');
          const ms = raw == null || String(raw).trim() === '' ? null : parseRetryAfter(String(raw).trim());
          if (ms != null) err.retryAfterMs = Math.min(ms, RETRY_AFTER_CAP_MS);
        }
        throw err;
      }
      try { return await res.json(); } catch (e) {
        throw Object.assign(new SourceError(`bad JSON: ${url}`, { source, url, status: res.status }), { retryable: ctl.signal.aborted });
      }
    } finally { clearTimeout(timer); }
  }

  async function queuedAttempt(url, headers, opts) {
    const release = await acquire(url, opts);
    try {
      return await attempt(url, headers);
    } catch (e) {
      // Penalise the host before the slot is handed to the next queued request.
      if (e instanceof SourceError && e.status === 429) {
        const wait = e.retryAfterMs ?? BACKOFF_429_MS[Math.min(opts?.n429 ?? 0, BACKOFF_429_MS.length - 1)];
        const st = stateFor(url);
        st.nextStart = Math.max(st.nextStart, Date.now() + wait);
      }
      throw e;
    } finally { release(); }
  }

  async function json(url, { headers } = {}) {
    const h = headersFor(url, headers);
    let retried = false;
    let n429 = 0;
    let after429 = false;
    for (;;) {
      try {
        return await queuedAttempt(url, h, { skipWait: after429, n429 });
      } catch (e) {
        if (!(e instanceof SourceError) || !e.retryable) throw e;
        if (e.status === 429) {
          if (n429 >= BACKOFF_429_MS.length) throw e;
          const wait = e.retryAfterMs ?? BACKOFF_429_MS[n429];
          n429 += 1;
          after429 = true;
          await sleep(wait);
          continue;
        }
        if (retried) throw e;
        retried = true;
      }
    }
  }

  async function jolpica(path) {
    const full = String(path).replace(/^\/+/, '');
    const qi = full.indexOf('?');
    const p0 = qi < 0 ? full : full.slice(0, qi);
    const q0 = qi < 0 ? '' : full.slice(qi + 1);
    const base = 'https://api.jolpi.ca/ergast/f1/' + p0.replace(/\.json$/, '');
    const extra = q0 ? '&' + q0 : '';
    let merged = null, tableKey = null, arrKey = null, got = 0, offset = 0;
    for (;;) {
      const data = await json(`${base}.json?limit=100${offset ? `&offset=${offset}` : ''}${extra}`);
      const mr = data?.MRData;
      if (!mr) throw new SourceError('missing MRData', { source: 'jolpica', url: base });
      const tk = Object.keys(mr).find(k => k.endsWith('Table'));
      const ak = tk && Object.keys(mr[tk]).find(k => Array.isArray(mr[tk][k]));
      if (!tk || !ak) return mr;
      if (!merged) { merged = mr; tableKey = tk; arrKey = ak; }
      else merged[tableKey][arrKey] = merged[tableKey][arrKey].concat(mr[tk][ak]);
      const n = mr[tk][ak].length;
      got += n;
      const total = Number(mr.total ?? 0);
      offset += 100;
      if (n === 0 || got >= total || got >= 1000) break;
    }
    return merged;
  }

  const openf1 = async (path, query = {}) => {
    const qs = new URLSearchParams(Object.entries(query).map(([k, v]) => [k, String(v)])).toString();
    return json(`https://api.openf1.org/v1/${String(path).replace(/^\/+/, '')}${qs ? '?' + qs : ''}`);
  };

  const sparql = async query => {
    const d = await json(`https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}&format=json`, { headers: { Accept: 'application/sparql-results+json' } });
    return d?.results?.bindings ?? [];
  };

  const WIKI = 'https://en.wikipedia.org/w/api.php';
  const PV_BATCH = 50;
  const PV_MAX_CALLS = 12; // per batch, continuation safety cap

  async function categoryMembers(cat, { depth = 0, limit = 500 } = {}) {
    const out = new Set();
    const seen = new Set();
    async function walk(c, d) {
      const title = /^Category:/i.test(c) ? c : `Category:${c}`;
      if (seen.has(title)) return;
      seen.add(title);
      const subs = [];
      let cont;
      do {
        if (out.size >= limit) return;
        const u = `${WIKI}?action=query&list=categorymembers&cmtitle=${encodeURIComponent(sp(title))}&cmlimit=500&cmtype=page%7Csubcat&format=json&formatversion=2&origin=*${cont ? `&cmcontinue=${encodeURIComponent(cont)}` : ''}`;
        const data = await json(u);
        for (const m of data?.query?.categorymembers ?? []) {
          if (m.ns === 0) { if (!/^List of /i.test(m.title) && out.size < limit) out.add(m.title); }
          else if (m.ns === 14) subs.push(m.title);
        }
        cont = data?.continue?.cmcontinue;
      } while (cont);
      if (d > 0) for (const s of subs) { if (out.size >= limit) return; await walk(s, d - 1); }
    }
    await walk(cat, depth);
    return [...out].slice(0, limit);
  }

  // Resolve a batch response back to input titles.
  function resolver(query) {
    const norm = new Map((query?.normalized ?? []).map(x => [x.from, x.to]));
    const redir = new Map((query?.redirects ?? []).map(x => [x.from, x.to]));
    const pages = new Map((query?.pages ?? []).map(p => [p.title, p]));
    return input => {
      let t = sp(input);
      if (norm.has(t)) t = norm.get(t);
      if (redir.has(t)) t = redir.get(t);
      return pages.get(t) ?? pages.get(sp(input));
    };
  }

  // 30-day pageviews per title. The API answers only part of a batch per request and
  // returns `continue: { pvipcontinue, continue }` for the rest, so each batch is
  // re-requested with those params until complete. A title whose page is missing, or
  // still has no `pageviews` after continuation, is left out of the map (no silent 0).
  // A page the API reports with only null/zero days maps to 0.
  // The returned map also carries `resolved`: input title -> page title after
  // normalisation and redirects, so callers can tell when two titles share one page.
  // If a call fails, the map gathered so far is returned (the caller's coverage gate
  // decides), and no further calls are made. `signal` is checked before every call:
  // once it aborts, pageviews rejects without calling again.
  async function pageviews(titles, { signal } = {}) {
    const out = new Map();
    out.resolved = new Map();
    const check = () => { if (signal?.aborted) throw new Error('cancelled'); };
    for (const batch of chunk([...titles], PV_BATCH)) {
      const base = `${WIKI}?action=query&prop=pageviews&pvipdays=30&titles=${encodeURIComponent(batch.map(sp).join('|'))}&format=json&formatversion=2&origin=*&redirects=1`;
      const views = new Map(); // resolved page title -> summed views
      let query = null;
      let cont = null;
      let failed = false;
      const seen = new Set();
      for (let i = 0; i < PV_MAX_CALLS; i++) {
        check();
        const qs = cont ? '&' + new URLSearchParams(cont).toString() : '';
        let data;
        try { data = await json(base + qs); } catch (e) {
          if (!(e instanceof SourceError)) throw e;
          failed = true;
          break;
        }
        query ??= data?.query;
        for (const p of data?.query?.pages ?? []) {
          if (!p?.pageviews || typeof p.pageviews !== 'object') continue;
          let n = 0;
          for (const v of Object.values(p.pageviews)) if (typeof v === 'number' && Number.isFinite(v)) n += v;
          views.set(p.title, Math.max(views.get(p.title) ?? 0, n));
        }
        const next = data?.continue;
        if (!next || typeof next !== 'object') break;
        const key = JSON.stringify(next);
        if (seen.has(key)) break; // no progress: stop rather than loop
        seen.add(key);
        cont = next;
      }
      const find = resolver(query);
      for (const t of batch) {
        const p = find(t);
        if (p?.title) out.resolved.set(t, p.title);
        if (p && views.has(p.title)) out.set(t, views.get(p.title));
      }
      if (failed) break;
    }
    return out;
  }

  // First-sentence intro extract per title ('' when missing). The map also carries
  // `resolved` (input title -> page title after normalisation and redirects) and
  // `disambiguation` (the input titles whose page is a disambiguation page).
  async function summaries(titles) {
    const out = new Map();
    out.resolved = new Map();
    out.disambiguation = new Set();
    for (const batch of chunk([...titles], 20)) {
      const u = `${WIKI}?action=query&prop=extracts%7Cpageprops&ppprop=disambiguation&exintro=1&explaintext=1&exsentences=1&exlimit=max&titles=${encodeURIComponent(batch.map(sp).join('|'))}&format=json&formatversion=2&origin=*&redirects=1`;
      const find = resolver((await json(u))?.query);
      for (const t of batch) {
        const p = find(t);
        out.set(t, p?.extract?.trim?.() ?? '');
        if (p?.title) out.resolved.set(t, p.title);
        if (p?.pageprops && 'disambiguation' in p.pageprops) out.disambiguation.add(t);
      }
    }
    return out;
  }

  return { json, jolpica, openf1, sparql, wiki: { categoryMembers, pageviews, summaries, titleFromUrl } };
}
