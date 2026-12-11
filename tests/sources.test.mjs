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

test('pageviews maps redirects/normalization back, underscores, missing => 0', async () => {
  const f = stub(url => {
    assert.ok(!new URL(url).searchParams.get('titles').includes('_'));
    return resp({ query: {
      normalized: [{ from: 'alan jones', to: 'Alan jones' }],
      redirects: [{ from: 'Alan jones', to: 'Alan Jones (racing driver)' }],
      pages: [
        { title: 'Alan Jones (racing driver)', pageviews: { a: 10, b: 5, c: null } },
        { title: 'Nobody', missing: true },
      ],
    } });
  });
  const s = makeSources({ fetch: f, env: 'node' });
  const m = await s.wiki.pageviews(['alan jones', 'Nobody', 'Thierry_Boutsen']);
  assert.equal(m.get('alan jones'), 15);
  assert.equal(m.get('Nobody'), 0);
  assert.equal(m.get('Thierry_Boutsen'), 0);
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
