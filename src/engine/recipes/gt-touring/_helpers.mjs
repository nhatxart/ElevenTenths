// Shared helpers for the gt-touring recipes: robust Wikipedia table parsing
// through the MediaWiki API (action=parse). Tables are located by their header
// text rather than by index, so page edits that add or move tables do not break
// a recipe. Only links to English Wikipedia articles are used as answers.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Parsed tables are cached per sources object (so tests with fake sources never
// share state) and per page title; several recipes read the same page. Only the
// extracted table rows are kept, not the whole page HTML, and each per-src cache
// is bounded. A failed fetch is evicted so the next candidate/day can retry.
const MAX_PAGES = 16;
const tableCache = new WeakMap(); // src -> Map<title, Promise<rows[][]>>
export function pageTables(src, title) {
  let m = tableCache.get(src);
  if (!m) tableCache.set(src, (m = new Map()));
  if (!m.has(title)) {
    const p = fetchPage(src, title).then(parseTables);
    p.catch(() => { if (m.get(title) === p) m.delete(title); });
    m.set(title, p);
    while (m.size > MAX_PAGES) m.delete(m.keys().next().value);
  }
  return m.get(title);
}

// One parse call. HTTP-level failures (429 with Retry-After backoff, timeouts,
// 5xx) are already retried by src.json, so they are not retried again here: fail
// fast and let the engine substitute the next candidate. The single extra attempt
// is for MediaWiki's transient API errors (maxlag, readonly, internal), which come
// back as HTTP 200 with an `error` object and are invisible to src.json.
const TRANSIENT_API = /^(maxlag|readonly|internal_api_error|ratelimited)/;
async function fetchPage(src, title) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=text&format=json&formatversion=2&redirects=1&disablelimitreport=1&disableeditsection=1&disabletoc=1&origin=*`;
  for (let i = 0; ; i++) {
    const d = await src.json(url);
    if (d?.parse?.text) return d.parse.text;
    const code = String(d?.error?.code ?? '');
    if (i === 0 && TRANSIENT_API.test(code)) { await sleep(1500); continue; }
    throw new Error(`no parse text for ${title}${code ? ` (${code})` : ''}`);
  }
}

export const stripTags = (s) =>
  String(s).replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#160;|&nbsp;/g, ' ')
    .replace(/&#91;|&#93;/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// All <table>s of a page as arrays of rows; each row is an array of cell HTML.
export function parseTables(html) {
  return (html.match(/<table[\s\S]*?<\/table>/g) ?? []).map((t) =>
    (t.match(/<tr[\s\S]*?<\/tr>/g) ?? []).map((r) => r.match(/<t[hd][\s\S]*?<\/t[hd]>/g) ?? []));
}

// First table whose header row (first row) text matches `re`.
export function findTable(tables, re) {
  return tables.find((rows) => rows.length > 1 && re.test(rows[0].map(stripTags).join(' | ')));
}

// English Wikipedia article links inside a cell: [{ title, text }].
export function cellLinks(cellHtml) {
  const out = [];
  for (const m of String(cellHtml).matchAll(/<a href="\/wiki\/([^"#?]+)"([^>]*)>([\s\S]*?)<\/a>/g)) {
    let title;
    try { title = decodeURIComponent(m[1]).replace(/_/g, ' '); } catch { continue; }
    if (/^(File|Special|Help|Category|Template|Wikipedia|Talk|Portal):/.test(title)) continue;
    if (/redlink=1|class="new"/.test(m[2])) continue;
    const text = stripTags(m[3]);
    if (!text || /^\d+$/.test(text)) continue;
    out.push({ title, text });
  }
  return out;
}

// "Jörg Bergmeister (racing driver)" -> "Jörg Bergmeister"
export const baseName = (title) => title.replace(/\s*\([^)]*\)\s*$/, '').trim();

export function ascii(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Given-name normalisation map (not answers): every form in a group is the same name.
// Shared with the rally, endurance and two-wheels helpers.
const NICKNAME_GROUPS = [
  ['Peter', 'Pete'], ['James', 'Jim', 'Jimmy'], ['Robert', 'Bob', 'Bobby'], ['William', 'Bill', 'Billy'],
  ['Michael', 'Mike'], ['Anthony', 'Tony'], ['Richard', 'Dick'], ['Joseph', 'Joe'],
];
const NICKNAMES = new Map(NICKNAME_GROUPS.flatMap((g) => g.map((n) => [n, g.filter((x) => x !== n)])));

/** "Peter Geoghegan" -> ["Pete Geoghegan"]: the same person under the other forms of the
 *  first name. Only for person-like names (2-4 words, no digits). */
export function nicknameAliases(name) {
  const toks = String(name).replace(/\s*\([^)]*\)\s*$/, '').trim().split(/\s+/);
  if (toks.length < 2 || toks.length > 4 || /\d/.test(name)) return [];
  const rest = toks.slice(1).join(' ');
  return (NICKNAMES.get(toks[0]) ?? []).map((n) => `${n} ${rest}`);
}

// Convert [{title}] to RawAnswers, deduped by title.
export function toAnswers(links, { name = baseName, useText = false } = {}) {
  const seen = new Set();
  const out = [];
  for (const l of links) {
    if (seen.has(l.title)) continue;
    seen.add(l.title);
    const answer = useText ? l.text : name(l.title);
    const aliases = ascii(answer) !== answer ? [ascii(answer)] : [];
    aliases.push(...nicknameAliases(answer));
    out.push({ answer, aliases, wiki: l.title });
  }
  return out;
}

// GT3 model names: players drop the trailing "Evo"/"Evo II"/"GT3"/"GT3 R" and often the
// make ("Audi R8 LMS GT3" -> "Audi R8 LMS", "R8 LMS"; "Mercedes-AMG GT3 Evo" ->
// "Mercedes-AMG GT3", "AMG GT3"). An alias that another answer also claims, or that is
// another answer's name, is not added.
const GT3_TAIL = /\s+(evo(?:\s*(?:ii|2))?|gt3(?:\s+r)?)$/i;
const GENERIC_MODEL = /^(gt3|gt|evo|ii|2|r|lms|amg|gt3r)$/i;
export function gt3Candidates(name) {
  const base = baseName(name);
  const forms = [base];
  let f = base;
  while (GT3_TAIL.test(f)) {
    const next = f.replace(GT3_TAIL, '').trim();
    if (next.split(/\s+/).length < 2) break; // keep make + model ("Mercedes-AMG" alone is a make)
    forms.push((f = next));
  }
  const out = new Set(forms.slice(1));
  for (const x of forms) {
    const toks = x.split(/\s+/);
    if (/-/.test(toks[0])) {
      // "Mercedes-AMG GT3" -> "AMG GT3"
      const sub = [toks[0].split('-').slice(1).join('-'), ...toks.slice(1)].join(' ');
      if (sub.split(/\s+/).length >= 2) out.add(sub);
    }
    // Without the make: needs a distinctive token ("R8 LMS", not "GT3 Evo") and not digits only.
    const rest = toks.slice(1);
    if (rest.length && rest.some((t) => !GENERIC_MODEL.test(t)) && !/^[\d\s]+$/.test(rest.join(' '))) out.add(rest.join(' '));
  }
  out.delete(base);
  return [...out];
}
export function withGt3Aliases(answers) {
  const key = (s) => ascii(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const cands = answers.map((a) => gt3Candidates(a.answer));
  const claims = new Map();
  answers.forEach((a, i) => {
    for (const k of new Set([a.answer, ...(a.aliases ?? [])].map(key))) claims.set(k, (claims.get(k) ?? new Set()).add(`own${i}`));
  });
  cands.forEach((cs, i) => { for (const c of cs) claims.set(key(c), (claims.get(key(c)) ?? new Set()).add(i)); });
  return answers.map((a, i) => {
    const ok = cands[i].filter((c) => claims.get(key(c)).size === 1);
    return ok.length ? { ...a, aliases: [...new Set([...(a.aliases ?? []), ...ok])] } : a;
  });
}

// Links from column `col` (index) of the rows whose header matches `re`.
export async function columnLinks(src, page, headerRe, col, { rowFilter } = {}) {
  const t = findTable(await pageTables(src, page), headerRe);
  if (!t) throw new Error(`table not found on ${page}: ${headerRe}`);
  const links = [];
  for (const row of t.slice(1)) {
    if (rowFilter && !rowFilter(row)) continue;
    if (row[col]) links.push(...cellLinks(row[col]));
  }
  return links;
}

// Factory for "Name a <thing> that won X" recipes backed by one Wikipedia table
// column. `era` is an optional list of {label, from, to} params applied to the
// year in the first cell. `skipSection` drops rows below a one-cell section row
// whose text matches it (used for the Phillip Island years of the Bathurst 1000).
export function tableRecipe(cfg) {
  const { id, series, difficulty, page, header, col, prompt, explain, drop, skipSection, eras, name, textFallback, colFromEnd, useText } = cfg;
  return {
    id,
    group: 'gt-touring',
    series,
    difficulty,
    params: (rng) => (eras ? rng.pick(eras) : {}),
    prompt,
    explain,
    async resolve(p, src) {
      const t = findTable(await pageTables(src, page), header);
      if (!t) throw new Error(`table not found on ${page}`);
      const links = [];
      const plain = [];
      let skipping = false;
      for (const row of t.slice(1)) {
        if (row.length === 1) { skipping = skipSection ? skipSection.test(stripTags(row[0])) : false; continue; }
        if (skipping) continue;
        if (p.from !== undefined) {
          const y = parseInt(stripTags(row[0]), 10);
          if (!(y >= p.from && y <= p.to)) continue;
        }
        // Rowspan'd leading cells (e.g. a wins count) shift columns; colFromEnd counts from the right.
        const cell = row[colFromEnd ? row.length - colFromEnd : col];
        if (!cell) continue;
        const ls = cellLinks(cell);
        links.push(...ls);
        // Unlinked cell (e.g. a car without its own article): keep its text, no wiki title.
        if (textFallback && !ls.length) {
          const txt = (name ?? baseName)(stripTags(cell));
          if (txt && !/^[-–—?]+$/.test(txt)) plain.push(txt);
        }
      }
      const out = toAnswers(links.filter((l) => !(drop && drop.test(l.title))), { name, useText });
      const have = new Set(out.map((a) => a.answer.toLowerCase()));
      for (const txt of plain) {
        if (have.has(txt.toLowerCase())) continue;
        have.add(txt.toLowerCase());
        out.push({ answer: txt, aliases: ascii(txt) !== txt ? [ascii(txt)] : [] });
      }
      return out;
    },
  };
}
