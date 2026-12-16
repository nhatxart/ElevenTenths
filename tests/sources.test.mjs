import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSources, SourceError, titleFromUrl } from '../src/engine/sources.mjs';

const UA = 'ElevenTenths/0.1 (+https://github.com/nhatxart/ElevenTenths)';

function resp(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}
function stub(handler) {
  const calls = [];
  const fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), opts });
    return handler(String(url), opts, calls.length);
  };
  fetch.calls = calls;
  return fetch;
}

test('node env sends User-Agent on all requests', async () => {
  const f = stub(() => resp({ ok: 1 }));
  const s = makeSources({ fetch: f, env: 'node' });
  await s.json('https://en.wikipedia.org/x');
  await s.json('https://api.jolpi.ca/x');
  for (const c of f.calls) assert.equal(c.opts.headers['User-Agent'], UA);
});

test('browser env sends Api-User-Agent only to wikimedia hosts', async () => {
  const f = stub(() => resp({ ok: 1 }));
  const s = makeSources({ fetch: f, env: 'browser' });
  await s.json('https://en.wikipedia.org/x');
  await s.json('https://query.wikidata.org/x');
  await s.json('https://api.jolpi.ca/x');
  await s.json('https://api.openf1.org/x');
  assert.equal(f.calls[0].opts.headers['Api-User-Agent'], UA);
  assert.equal(f.calls[1].opts.headers['Api-User-Agent'], UA);
  assert.equal(f.calls[0].opts.headers['User-Agent'], undefined);
  assert.deepEqual(f.calls[2].opts.headers ?? {}, {});
  assert.deepEqual(f.calls[3].opts.headers ?? {}, {});
});

test('pageviews batches 50 titles per request', async () => {
  const f = stub(url => {
    const u = new URL(url);
    const titles = u.searchParams.get('titles').split('|');
    return resp({ query: { pages: titles.map(t => ({ title: t, pageviews: { a: 1, b: 2, c: null } })) } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const titles = Array.from({ length: 120 }, (_, i) => `Person ${i}`);
  const m = await s.wiki.pageviews(titles);
  assert.equal(f.calls.length, 3);
  assert.equal(m.size, 120);
  assert.equal(m.get('Person 7'), 3);
});

test('pageviews maps redirects/normalization back, underscores; missing or no-data pages are absent', async () => {
  const f = stub(url => {
    assert.ok(!new URL(url).searchParams.get('titles').includes('_'));
    return resp({ query: {
      normalized: [{ from: 'alan jones', to: 'Alan jones' }],
      redirects: [{ from: 'Alan jones', to: 'Alan Jones (racing driver)' }],
      pages: [
        { title: 'Alan Jones (racing driver)', pageviews: { a: 10, b: 5, c: null } },
        { title: 'Nobody', missing: true },
        { title: 'Quiet Page', pageviews: { a: null, b: 0 } },
        { title: 'Thierry Boutsen' },
      ],
    } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const m = await s.wiki.pageviews(['alan jones', 'Nobody', 'Thierry_Boutsen', 'Quiet Page']);
  assert.equal(m.get('alan jones'), 15);
  assert.equal(m.has('Nobody'), false);
  assert.equal(m.has('Thierry_Boutsen'), false); // no data, not a silent 0
  assert.equal(m.get('Quiet Page'), 0); // API reported the page, with zero views
});

test('pageviews follows continue within a batch until complete (3 calls)', async () => {
  const titles = ['Ann', 'Bob', 'Cid', 'Dee', 'Eve'];
  const done = { 1: ['Ann', 'Bob'], 2: ['Cid', 'Dee'], 3: ['Eve'] };
  const cont = { 1: { pvipcontinue: 'Cid|x', continue: '||' }, 2: { pvipcontinue: 'Eve|y', continue: '||' } };
  const f = stub((url, _o, n) => {
    const u = new URL(url);
    assert.deepEqual(u.searchParams.get('titles').split('|'), titles);
    if (n === 1) assert.equal(u.searchParams.get('pvipcontinue'), null);
    else {
      assert.equal(u.searchParams.get('pvipcontinue'), cont[n - 1].pvipcontinue);
      assert.equal(u.searchParams.get('continue'), '||');
    }
    const pages = titles.map(t => (done[n].includes(t) ? { title: t, pageviews: { a: t.length * n, b: null } } : { title: t }));
    return resp({ ...(cont[n] ? { continue: cont[n] } : {}), query: { pages } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const m = await s.wiki.pageviews(titles);
  assert.equal(f.calls.length, 3);
  assert.deepEqual(Object.fromEntries(m), { Ann: 3, Bob: 3, Cid: 6, Dee: 6, Eve: 9 });
});

test('pageviews stops on a repeated continue token and leaves the rest absent', async () => {
  const f = stub(() => resp({ continue: { pvipcontinue: 'same', continue: '||' }, query: { pages: [{ title: 'A', pageviews: { a: 4 } }, { title: 'B' }] } }));
  const s = makeSources({ fetch: f, env: 'node' });
  const m = await s.wiki.pageviews(['A', 'B']);
  assert.equal(f.calls.length, 2);
  assert.equal(m.get('A'), 4);
  assert.equal(m.has('B'), false);
});

test('pageviews stops a batch after 12 calls', async () => {
  let k = 0;
  const f = stub(() => resp({ continue: { pvipcontinue: `t${++k}`, continue: '||' }, query: { pages: [{ title: 'A', pageviews: { a: 4 } }, { title: 'B' }] } }));
  const s = makeSources({ fetch: f, env: 'node', limits: { 'en.wikipedia.org': { concurrency: 4, gapMs: 0 } } });
  const m = await s.wiki.pageviews(['A', 'B']);
  assert.equal(f.calls.length, 12);
  assert.equal(m.get('A'), 4);
  assert.equal(m.has('B'), false);
});

test('pageviews continues within each of two batches; tokens do not leak between batches', async () => {
  const titles = Array.from({ length: 60 }, (_, i) => `P${i}`);
  const f = stub((url) => {
    const u = new URL(url);
    const batch = u.searchParams.get('titles').split('|');
    const cont = u.searchParams.get('pvipcontinue');
    const half = Math.ceil(batch.length / 2);
    const part = cont ? batch.slice(half) : batch.slice(0, half);
    const pages = batch.map((t) => (part.includes(t) ? { title: t, pageviews: { a: 7 } } : { title: t }));
    return resp({ ...(cont ? {} : { continue: { pvipcontinue: batch[half], continue: '||' } }), query: { pages } });
  });
  const s = makeSources({ fetch: f, env: 'node', limits: { 'en.wikipedia.org': { concurrency: 4, gapMs: 0 } } });
  const m = await s.wiki.pageviews(titles);
  assert.equal(f.calls.length, 4);
  assert.equal(new URL(f.calls[0].url).searchParams.get('pvipcontinue'), null);
  assert.equal(new URL(f.calls[2].url).searchParams.get('pvipcontinue'), null);
  assert.equal(new URL(f.calls[2].url).searchParams.get('titles').split('|').length, 10);
  assert.equal(m.size, 60);
  assert.ok([...m.values()].every((v) => v === 7));
});

test('pageviews returns the partial map when a later call fails', async () => {
  const f = stub((url, _o, n) => (n === 1
    ? resp({ continue: { pvipcontinue: 'B', continue: '||' }, query: { pages: [{ title: 'A', pageviews: { a: 9 } }, { title: 'B' }] } })
    : resp({}, 500)));
  const s = makeSources({ fetch: f, env: 'node', limits: { 'en.wikipedia.org': { concurrency: 4, gapMs: 0 } } });
  const m = await s.wiki.pageviews(['A', 'B']);
  assert.equal(m.get('A'), 9);
  assert.equal(m.has('B'), false);
  assert.equal(f.calls.length, 3); // first call, then the failing continuation and its one retry
});

test('pageviews stops calling once its signal aborts', async () => {
  const ctl = new AbortController();
  const f = stub(() => {
    ctl.abort();
    return resp({ continue: { pvipcontinue: 'B', continue: '||' }, query: { pages: [{ title: 'A', pageviews: { a: 1 } }, { title: 'B' }] } });
  });
  const s = makeSources({ fetch: f, env: 'node', limits: { 'en.wikipedia.org': { concurrency: 4, gapMs: 0 } } });
  const titles = Array.from({ length: 120 }, (_, i) => (i === 0 ? 'A' : i === 1 ? 'B' : `T${i}`));
  await assert.rejects(s.wiki.pageviews(titles, { signal: ctl.signal }), /cancel/);
  assert.equal(f.calls.length, 1);
});

test('en.wikipedia.org has a small default gap between request starts', async () => {
  const sleeps = [];
  const f = stub(() => resp({ query: { pages: [] } }));
  const s = makeSources({ fetch: f, env: 'node', sleep: async (ms) => { sleeps.push(ms); } });
  await s.json('https://en.wikipedia.org/a');
  await s.json('https://en.wikipedia.org/b');
  assert.ok(sleeps.length === 1 && sleeps[0] > 50 && sleeps[0] <= 100, String(sleeps));
});

test('summaries map to first sentence, follow redirects, batches of 20', async () => {
  const f = stub(url => {
    const u = new URL(url);
    assert.equal(u.searchParams.get('exlimit'), 'max');
    return resp({ query: {
      redirects: [{ from: 'Checo', to: 'Sergio Pérez' }],
      pages: [{ title: 'Sergio Pérez', extract: 'Sergio is a driver.' }],
    } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const m = await s.wiki.summaries(['Checo', 'Ghost']);
  assert.equal(m.get('Checo'), 'Sergio is a driver.');
  assert.equal(m.get('Ghost'), '');
  const f2 = stub(() => resp({ query: { pages: [] } }));
  await makeSources({ fetch: f2, env: 'node' }).wiki.summaries(Array.from({ length: 45 }, (_, i) => 'T' + i));
  assert.equal(f2.calls.length, 3);
});

test('timeout rejects with SourceError after 1 retry (2 calls)', async () => {
  const f = stub((url, opts) => new Promise((_, rej) => {
    opts.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' })));
  }));
  const s = makeSources({ fetch: f, env: 'node', timeoutMs: 20 });
  await assert.rejects(s.json('https://api.jolpi.ca/x'), e => e instanceof SourceError && e.source === 'jolpica');
  assert.equal(f.calls.length, 2);
});

test('retries on 429/5xx, fails immediately on other 4xx', async () => {
  let n = 0;
  const f = stub(() => (++n === 1 ? resp({}, 503) : resp({ v: 1 })));
  const s = makeSources({ fetch: f, env: 'node' });
  assert.deepEqual(await s.json('https://api.openf1.org/x'), { v: 1 });
  assert.equal(f.calls.length, 2);
  const f2 = stub(() => resp({}, 404));
  await assert.rejects(makeSources({ fetch: f2, env: 'node' }).json('https://query.wikidata.org/x'),
    e => e instanceof SourceError && e.status === 404 && e.source === 'wikidata');
  assert.equal(f2.calls.length, 1);
});

test('titleFromUrl percent-decodes', () => {
  assert.equal(titleFromUrl('http://en.wikipedia.org/wiki/Thierry_Boutsen'), 'Thierry Boutsen');
  assert.equal(titleFromUrl('https://en.wikipedia.org/wiki/Sergio_P%C3%A9rez'), 'Sergio Pérez');
  assert.equal(makeSources({ fetch: stub(() => resp({})), env: 'node' }).wiki.titleFromUrl('http://en.wikipedia.org/wiki/A_B'), 'A B');
});

test('jolpica paginates and merges', async () => {
  const f = stub(url => {
    const off = Number(new URL(url).searchParams.get('offset') ?? 0);
    const rows = Array.from({ length: Math.min(100, 230 - off) }, (_, i) => ({ id: off + i }));
    return resp({ MRData: { total: '230', limit: '100', offset: String(off), DriverTable: { constructorId: 'williams', Drivers: rows } } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const mr = await s.jolpica('constructors/williams/results/1/drivers');
  assert.equal(mr.DriverTable.Drivers.length, 230);
  assert.equal(f.calls.length, 3);
  assert.ok(f.calls[0].url.startsWith('https://api.jolpi.ca/ergast/f1/constructors/williams/results/1/drivers.json'));
});

test('openf1 and sparql build urls', async () => {
  const f = stub(url => resp(url.includes('sparql') ? { results: { bindings: [{ a: 1 }] } } : [{ x: 1 }]));
  const s = makeSources({ fetch: f, env: 'node' });
  assert.deepEqual(await s.openf1('sessions', { year: 2024 }), [{ x: 1 }]);
  assert.equal(f.calls[0].url, 'https://api.openf1.org/v1/sessions?year=2024');
  assert.deepEqual(await s.sparql('SELECT 1'), [{ a: 1 }]);
  assert.match(f.calls[1].url, /^https:\/\/query\.wikidata\.org\/sparql\?query=SELECT(%20|\+)1&format=json/);
});

test('categoryMembers: ns0 only, drops List of, recurses, dedupes, limit, continue', async () => {
  const f = stub(url => {
    const u = new URL(url);
    const cat = u.searchParams.get('cmtitle');
    if (cat === 'Category:Root') {
      if (!u.searchParams.get('cmcontinue')) return resp({ continue: { cmcontinue: 'c1' }, query: { categorymembers: [
        { ns: 0, title: 'A' }, { ns: 0, title: 'List of X' }, { ns: 14, title: 'Category:Sub' }] } });
      return resp({ query: { categorymembers: [{ ns: 0, title: 'B' }] } });
    }
    return resp({ query: { categorymembers: [{ ns: 0, title: 'A' }, { ns: 0, title: 'C' }] } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  assert.deepEqual(await s.wiki.categoryMembers('Root'), ['A', 'B']);
  assert.deepEqual((await s.wiki.categoryMembers('Category:Root', { depth: 1 })).sort(), ['A', 'B', 'C']);
  assert.equal((await s.wiki.categoryMembers('Root', { depth: 1, limit: 2 })).length, 2);
});

test('every api.php request carries origin=* (CORS)', async () => {
  const f = stub(() => resp({ query: { pages: [], categorymembers: [] } }));
  const s = makeSources({ fetch: f, env: 'browser' });
  await s.wiki.categoryMembers('Root');
  await s.wiki.pageviews(['A']);
  await s.wiki.summaries(['A']);
  assert.equal(f.calls.length, 3);
  for (const c of f.calls) assert.equal(new URL(c.url).searchParams.get('origin'), '*');
});

test('jolpica path with query keeps .json before the query', async () => {
  const f = stub(() => resp({ MRData: { total: '1', DriverTable: { Drivers: [{}] } } }));
  await makeSources({ fetch: f, env: 'node' }).jolpica('drivers?foo=bar');
  assert.match(f.calls[0].url, /\/drivers\.json\?limit=100&foo=bar$/);
});

// ---------- politeness ----------
const tick = (ms = 1) => new Promise((r) => setTimeout(r, ms));

test('jolpica requests never overlap', async () => {
  let active = 0, maxActive = 0;
  const f = stub(async () => {
    active++; maxActive = Math.max(maxActive, active);
    await tick(5);
    active--;
    return resp({ MRData: { total: '1', RaceTable: { Races: [{ x: 1 }] } } });
  });
  const s = makeSources({ fetch: f, env: 'node', limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
  await Promise.all([1, 2, 3, 4].map((i) => s.jolpica(`${2000 + i}/results`)));
  assert.equal(f.calls.length, 4);
  assert.equal(maxActive, 1);
});

test('jolpica start gap is honoured', async () => {
  const starts = [];
  const f = stub(async () => { starts.push(Date.now()); return resp({ ok: 1 }); });
  const s = makeSources({ fetch: f, env: 'node', limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 40 } } });
  await Promise.all([s.json('https://api.jolpi.ca/a'), s.json('https://api.jolpi.ca/b'), s.json('https://api.jolpi.ca/c')]);
  assert.ok(starts[1] - starts[0] >= 35);
  assert.ok(starts[2] - starts[1] >= 35);
});

test('default limits: other hosts can run in parallel', async () => {
  let active = 0, maxActive = 0;
  const f = stub(async () => { active++; maxActive = Math.max(maxActive, active); await tick(5); active--; return resp({}); });
  const s = makeSources({ fetch: f, env: 'node' });
  await Promise.all([1, 2, 3].map((i) => s.json(`https://example.org/${i}`)));
  assert.ok(maxActive > 1 && maxActive <= 4);
});

test('429 then 200 succeeds, honouring Retry-After (capped at 5s)', async () => {
  const sleeps = [];
  const f = stub((url, o, n) => n === 1
    ? { ok: false, status: 429, headers: { get: (k) => (k.toLowerCase() === 'retry-after' ? '2' : null) }, json: async () => ({}) }
    : resp({ ok: 1 }));
  const s = makeSources({ fetch: f, env: 'node', sleep: async (ms) => { sleeps.push(ms); } });
  assert.deepEqual(await s.json('https://en.wikipedia.org/x'), { ok: 1 });
  assert.deepEqual(sleeps, [2000]);

  const sleeps2 = [];
  const f2 = stub((u, o, n) => n === 1
    ? { ok: false, status: 429, headers: { get: () => '60' }, json: async () => ({}) }
    : resp({ ok: 1 }));
  const s2 = makeSources({ fetch: f2, env: 'node', sleep: async (ms) => { sleeps2.push(ms); } });
  await s2.json('https://en.wikipedia.org/x');
  assert.deepEqual(sleeps2, [5000]);
});

test('429 without Retry-After backs off 1s then 2s; three 429s throw SourceError 429', async () => {
  const sleeps = [];
  const f = stub(() => resp({}, 429));
  const s = makeSources({ fetch: f, env: 'node', sleep: async (ms) => { sleeps.push(ms); } });
  await assert.rejects(s.json('https://api.jolpi.ca/x'), (e) => e instanceof SourceError && e.status === 429);
  assert.equal(f.calls.length, 3);
  assert.deepEqual(sleeps.filter((x) => x >= 1000), [1000, 2000]);
});

test('5xx still gets exactly one retry', async () => {
  const f = stub(() => resp({}, 503));
  const s = makeSources({ fetch: f, env: 'node', sleep: async () => {} });
  await assert.rejects(s.json('https://en.wikipedia.org/x'), (e) => e.status === 503);
  assert.equal(f.calls.length, 2);
});

test('jolpica path splits on the first ? only', async () => {
  const f = stub(() => resp({ MRData: { total: '0', RaceTable: { Races: [] } } }));
  const s = makeSources({ fetch: f, env: 'node', sleep: async () => {}, limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
  await s.jolpica('2020/results?a=1?b=2');
  assert.ok(f.calls[0].url.endsWith('2020/results.json?limit=100&a=1?b=2'), f.calls[0].url);
});

test('real Response 429 without Retry-After backs off exactly 1s then 2s', async () => {
  const sleeps = [];
  let n = 0;
  const f = async () => (++n <= 2 ? new Response('{}', { status: 429 }) : new Response('{"ok":1}', { status: 200 }));
  const s = makeSources({ fetch: f, env: 'node', sleep: async (ms) => { sleeps.push(ms); }, limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
  assert.deepEqual(await s.json('https://api.jolpi.ca/x'), { ok: 1 });
  assert.deepEqual(sleeps, [1000, 2000]);
});

test('real Response 429 with blank or garbage Retry-After falls back to backoff', async () => {
  for (const v of ['', '   ', 'soon']) {
    const sleeps = [];
    let n = 0;
    const f = async () => (++n === 1 ? new Response('{}', { status: 429, headers: { 'retry-after': v } }) : new Response('{}', { status: 200 }));
    const s = makeSources({ fetch: f, env: 'node', sleep: async (ms) => { sleeps.push(ms); }, limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
    await s.json('https://api.jolpi.ca/x');
    assert.deepEqual(sleeps, [1000], JSON.stringify(v));
  }
});

test('a 429 pushes the host start time forward for other queued requests; waiters stay FIFO', async () => {
  const order = [];
  const f = stub(async (url) => { order.push(url.split('/').pop()); return resp({}); });
  const s = makeSources({ fetch: f, env: 'node', limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
  await Promise.all(['a', 'b', 'c', 'd'].map((x) => s.json(`https://api.jolpi.ca/${x}`)));
  assert.deepEqual(order, ['a', 'b', 'c', 'd']);

  const sleeps = [];
  let n = 0;
  const g = async () => (++n === 1 ? new Response('{}', { status: 429 }) : new Response('{}', { status: 200 }));
  const s2 = makeSources({ fetch: g, env: 'node', sleep: async (ms) => { sleeps.push(ms); }, limits: { 'api.jolpi.ca': { concurrency: 2, gapMs: 0 } } });
  await Promise.all([s2.json('https://api.jolpi.ca/a'), (async () => { await tick(5); return s2.json('https://api.jolpi.ca/b'); })()]);
  // b started after the 429 on a, so it waited out the penalty (other than its own retry sleep)
  assert.ok(sleeps.length >= 2, JSON.stringify(sleeps));
});

test('429 penalty applies to the already-queued waiter (concurrency 1)', async () => {
  const starts = {};
  let first = true;
  const f = async (url) => {
    const k = url.split('/').pop();
    (starts[k] ??= []).push(Date.now());
    if (k === 'a' && first) { first = false; return new Response('{}', { status: 429, headers: { 'retry-after': '0.08' } }); }
    return new Response('{}', { status: 200 });
  };
  const s = makeSources({ fetch: f, env: 'node', limits: { 'api.jolpi.ca': { concurrency: 1, gapMs: 0 } } });
  await Promise.all(['a', 'b', 'c'].map((x) => s.json(`https://api.jolpi.ca/${x}`)));
  assert.ok(starts.b[0] - starts.a[0] >= 70, `b started ${starts.b[0] - starts.a[0]}ms after a`);
  assert.ok(starts.c[0] - starts.a[0] >= 70);
});

test('pageviews and summaries expose resolved titles; summaries flag disambiguation pages', async () => {
  const f = stub((url) => {
    const u = new URL(url);
    if (u.searchParams.get('prop') === 'pageviews') {
      return resp({ query: {
        redirects: [{ from: 'Bugatti Circuit', to: 'Circuit de la Sarthe' }],
        pages: [{ title: 'Circuit de la Sarthe', pageviews: { a: 5 } }],
      } });
    }
    assert.equal(u.searchParams.get('prop'), 'extracts|pageprops');
    assert.equal(u.searchParams.get('ppprop'), 'disambiguation');
    return resp({ query: {
      normalized: [{ from: 'hans Rauch', to: 'Hans Rauch' }],
      redirects: [{ from: 'Zytek 06S', to: 'Reynard Motorsport' }],
      pages: [
        { title: 'Reynard Motorsport', extract: 'Reynard was a constructor.' },
        { title: 'Hans Rauch', extract: 'Hans Rauch may refer to:', pageprops: { disambiguation: '' } },
      ],
    } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const pv = await s.wiki.pageviews(['Bugatti Circuit', 'Circuit de la Sarthe']);
  assert.equal(pv.resolved.get('Bugatti Circuit'), 'Circuit de la Sarthe');
  assert.equal(pv.resolved.get('Circuit de la Sarthe'), 'Circuit de la Sarthe');
  assert.equal(pv.get('Bugatti Circuit'), 5);
  const sm = await s.wiki.summaries(['Zytek 06S', 'hans Rauch']);
  assert.equal(sm.resolved.get('Zytek 06S'), 'Reynard Motorsport');
  assert.equal(sm.resolved.get('hans Rauch'), 'Hans Rauch');
  assert.deepEqual([...sm.disambiguation], ['hans Rauch']);
});
