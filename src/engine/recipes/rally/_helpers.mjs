// Shared helpers for rally recipes.
import { nicknameAliases } from '../_shared/names.mjs';
//
// Two sources are combined:
// - Wikidata rally editions: instance of Q101246533 (rally edition), event via P3450
//   (sports season of a series), winner via P1346. Coverage has whole-era gaps.
// - The rally's English Wikipedia article (action=parse), whose winners tables are found
//   by header text (a "Driver"/"Winner"/"Rider" column; a "Rank" column limits to rank 1).
//   Unlinked winners are kept as plain-text answers so the set stays complete.
export const WIKI_ARTICLE = `?article schema:about ?w; schema:isPartOf <https://en.wikipedia.org/> .`;

// Wikidata/Wikipedia links that point at the wrong person (namesakes). Maps the bad title
// to the rally driver's title, or to null to drop it.
export const TITLE_FIX = new Map([
  ['Ian Duncan, Baron Duncan of Springbank', 'Ian Duncan (rally driver)'],
  ['Roger Masson', null], // Swiss army officer; the Tour de Corse co-driver has no article
]);
const fixTitle = (t) => (TITLE_FIX.has(t) ? TITLE_FIX.get(t) : t);

const baseName = (t) => String(t).replace(/\s*\([^)]*\)\s*$/, '').trim();
const PARTICLES = new Set(['de', 'da', 'di', 'del', 'della', 'van', 'von', 'der', 'den', 'la', 'le', 'du', 'dos']);
const SUFFIX_RE = /,?\s+(Sr\.?|Jr\.?|Snr\.?|Jnr\.?|II|III)$/i;

// Natural aliases for a person's name: surname (with particle), and for "Carlos Sainz Sr."
// the name and surname without the generational suffix. A bare "Sr."/"Jr." is never an alias.
export function nameAliases(answer) {
  const out = [];
  let core = baseName(answer);
  if (core.includes(',')) { core = core.split(',')[0].trim(); out.push(core); }
  if (SUFFIX_RE.test(core)) { core = core.replace(SUFFIX_RE, '').trim(); out.push(core); }
  const parts = core.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    const last = parts[parts.length - 1];
    if (last.replace(/[^\p{L}]/gu, '').length >= 3) out.push(last);
    const prev = parts[parts.length - 2];
    if (parts.length > 2 && PARTICLES.has(prev.toLowerCase())) out.push(`${prev} ${last}`);
    out.push(...nicknameAliases(core)); // "Bob Neyret" <-> "Robert Neyret"
  }
  return [...new Set(out)].filter((a) => a !== answer && !/^(sr|jr|snr|jnr|ii|iii)\.?$/i.test(a));
}

// Full names that sources use for a titled person but neither Wikipedia nor Wikidata
// records as a redirect or alias (the Canarias table writes "Eugenio Ortiz").
const NAME_ALIASES = new Map([
  ['Genito Ortiz', ['Eugenio Ortiz']],
]);

function answerFor(wiki, extra = {}) {
  const answer = baseName(wiki);
  return { answer, aliases: [...nameAliases(answer), ...(NAME_ALIASES.get(wiki) ?? [])], wiki, ...extra };
}

// Turn SPARQL bindings that carry ?w (item), ?article and optional ?sl into RawAnswers.
// The English Wikipedia title (minus any parenthetical) is the answer.
export function toAnswers(rows, src, extra = {}) {
  const seen = new Map();
  for (const b of rows) {
    if (!b.article) continue;
    const wiki = fixTitle(src.wiki.titleFromUrl(b.article.value));
    if (!wiki || seen.has(wiki)) continue;
    const a = answerFor(wiki, { ...(b.sl ? { sitelinks: Number(b.sl.value) } : {}), ...extra });
    // Wikidata label and English alt labels ("Chus Puras"); "Surname, Given" forms are skipped.
    const names = [b.label?.value, ...String(b.alts?.value ?? '').split('|')].filter((n) => n && n !== a.answer && !n.includes(','));
    if (names.length) a.aliases = [...new Set([...a.aliases, ...names, ...names.flatMap(nameAliases)])];
    seen.set(wiki, a);
  }
  return [...seen.values()];
}

// Merge answer lists: same wiki title or same normalised name is one answer. A plain-text
// answer (no article) that equals a linked answer's name without "Sr."/"Jr." joins it
// ("Carlos Sainz" in one table, "Carlos Sainz Sr." linked in another).
const nkey = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function union(...lists) {
  const out = [];
  const byWiki = new Map();
  const byName = new Map();
  const merge = (prev, a) => {
    prev.aliases = [...new Set([...(prev.aliases || []), ...(a.aliases || [])])];
    if (!prev.wiki && a.wiki) { prev.wiki = a.wiki; byWiki.set(a.wiki, prev); }
    if (prev.sitelinks == null && a.sitelinks != null) prev.sitelinks = a.sitelinks;
  };
  for (const a of lists.flat()) {
    const prev = (a.wiki && byWiki.get(a.wiki)) || byName.get(nkey(a.answer));
    if (prev) { merge(prev, a); continue; }
    const c = { ...a, aliases: [...(a.aliases || [])] };
    out.push(c);
    if (c.wiki) byWiki.set(c.wiki, c);
    byName.set(nkey(c.answer), c);
  }
  // Plain-text names also join a linked answer through its full-name aliases (the page's
  // spelling, the Wikidata label) or its name without "Sr."/"Jr.".
  const core = new Map();
  for (const a of out) {
    if (!a.wiki) continue;
    if (SUFFIX_RE.test(a.answer)) core.set(nkey(a.answer.replace(SUFFIX_RE, '')), a);
    for (const al of a.aliases || []) if (/\s/.test(al.trim()) && !core.has(nkey(al))) core.set(nkey(al), a);
  }
  return out.filter((a) => {
    const host = !a.wiki && core.get(nkey(a.answer));
    if (host) { merge(host, a); return false; }
    return true;
  });
}

// ---------- Wikipedia tables ----------

const pageCache = new Map(); // title -> Promise<html>; one fetch per page per session
export function pageHtml(src, title) {
  if (!pageCache.has(title)) {
    // src.json already backs off on 429 (Retry-After) and retries once on network errors.
    const p = src.json(`https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=text&format=json&formatversion=2&redirects=1&origin=*`)
      .then((d) => {
        if (!d?.parse?.text) throw new Error(`no parse text for ${title}`);
        return d.parse.text;
      });
    p.catch(() => pageCache.delete(title));
    pageCache.set(title, p);
  }
  return pageCache.get(title);
}

export const stripTags = (s) =>
  String(s).replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<span class="noprint[\s\S]*?<\/span>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#160;|&nbsp;/g, ' ')
    .replace(/&#91;|&#93;/g, '').replace(/&amp;/g, '&').replace(/&quot;|&#34;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ').trim();

// A table as a grid of rows with rowspan/colspan expanded. Each slot is
// { html, text, th, origin } where origin is true only in the cell's own first row/column.
export function tableGrid(tableHtml) {
  const grid = [];
  const carry = []; // col -> { slot, left }
  for (const tr of tableHtml.match(/<tr[\s\S]*?<\/tr>/g) ?? []) {
    const row = [];
    let col = 0;
    const fill = () => {
      while (carry[col] && carry[col].left > 0) {
        row[col] = { ...carry[col].slot, origin: false };
        carry[col].left -= 1;
        col += 1;
      }
    };
    for (const m of tr.matchAll(/<(t[hd])(\s[^>]*)?>([\s\S]*?)<\/t[hd]>/g)) {
      fill();
      const attrs = m[2] || '';
      const rs = Math.max(1, Number(/rowspan="?(\d+)/.exec(attrs)?.[1] ?? 1));
      const cs = Math.max(1, Math.min(20, Number(/colspan="?(\d+)/.exec(attrs)?.[1] ?? 1)));
      const slot = { html: m[3], text: stripTags(m[3]), th: m[1] === 'th' };
      for (let k = 0; k < cs; k++) {
        row[col] = { ...slot, origin: k === 0 };
        if (rs > 1) carry[col] = { slot: { ...slot, origin: false }, left: rs - 1 };
        col += 1;
      }
    }
    fill();
    grid.push(row);
  }
  return grid;
}

const BAD_TEXT = /not held|cancel|no winner|no event|annul|abandon|unknown|^none$|^n\/?a$|^[-–—?]*$|\d/i;
const BAD_CELL = /not held|cancel|postpone|^no |no winners?\b|annul|abandon|^[-–—?]*$/i;
const CLASS_ONLY = /^(small|light|medium) (cars|class)/i; // class winners listed beside the overall winner
const NAMESPACE = /^(File|Special|Help|Category|Template|Wikipedia|Talk|Portal):/;

// First person named in a crew cell (the driver comes before co-drivers): a link when
// the name has an English article, otherwise the plain text.
export function firstPerson(cellHtml) {
  const html = String(cellHtml).replace(/<img[^>]*>/g, '').replace(/<span class="noprint[\s\S]*?<\/span>/g, '');
  const whole = stripTags(html);
  if (BAD_CELL.test(whole) || CLASS_ONLY.test(whole)) return null;
  const seg = html.split(/<br\s*\/?>|\s\/|\/\s|\s&amp;\s|<\/p>|<\/li>/)[0];
  for (const m of seg.matchAll(/<a href="\/wiki\/([^"#?]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const text = stripTags(m[2]);
    if (!text || /^[A-Z]{1,3}$/.test(text)) continue; // flags, nationality codes
    let title;
    try { title = decodeURIComponent(m[1]).replace(/_/g, ' '); } catch { continue; }
    if (NAMESPACE.test(title)) continue;
    title = fixTitle(title);
    if (!title) return plainPerson(text); // namesake link: keep the name only
    const a = answerFor(title);
    // The page's own spelling ("Petre G. Cristea" for "P. G. Cristea") is a natural alias.
    if (baseName(title) !== text && !/\d/.test(text)) a.aliases = [...new Set([...a.aliases, text, ...nameAliases(text)])];
    return a;
  }
  const text = stripTags(seg).replace(/^[^:]{0,30}:\s*/, '').replace(/\([^)]*\)/g, ' ')
    .replace(/["“”][^"“”]*["“”]/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < 3 || BAD_TEXT.test(text)) return null;
  return plainPerson(text);
}

// A plain-text name; an honorific ("Miss Kitty Brunell", "Col. X") becomes an alias only.
const HONORIFIC = /^(Miss|Mrs\.?|Mr\.?|Mme\.?|Madame|Col\.?|Colonel|Capt\.?|Captain|Cdt\.?|Commandant|Lt\.?|Major|Maj\.?|Sir|Dr\.?|Count|Comte|Baron|Prince)\s+/i;
export function plainPerson(text) {
  const t = String(text).trim();
  const bare = t.replace(HONORIFIC, '').trim();
  if (bare !== t && bare.length >= 3) return { answer: bare, aliases: [...new Set([t, ...nameAliases(bare)])] };
  return { answer: t, aliases: nameAliases(t) };
}

export const PERSON_COL = /^(driver|winner|winners|winner\(s\)|winning driver|rider)\b/i;
export const CODRIVER_COL = /^(winning )?co-?drivers?\b/i;

// Winners from every table on a page that has a person column (`col`, default a
// driver/winner/rider header) and a year in the first column. With a Rank column only
// rank-1 rows count. `tables` keeps only tables whose header text matches; `from`/`to`
// filter years.
export async function pageWinners(src, page, { from, to, tables: tableFilter, col = PERSON_COL, min = 8, earliest } = {}) {
  const out = parseWinners(await pageHtml(src, page), { from, to, tables: tableFilter, col });
  // The page is the complete source: a parse that finds too little (a renamed header, a
  // moved table) must fail the candidate instead of serving a partial Wikidata set.
  if (out.rows < min) throw new Error(`rally: only ${out.rows} winner rows parsed on ${page}`);
  if (earliest && !(out.firstYear <= earliest)) throw new Error(`rally: ${page} table starts in ${out.firstYear}, expected <= ${earliest}`);
  return canonicalize(src, out.answers);
}

// Pure part of pageWinners: { answers, rows, firstYear } from page HTML.
export function parseWinners(html, { from, to, tables: tableFilter, col = PERSON_COL } = {}) {
  const out = [];
  let rows = 0;
  let firstYear = Infinity;
  const isCol = (c) => c?.th && c.origin && col.test(c.text);
  for (const t of html.match(/<table[\s\S]*?<\/table>/g) ?? []) {
    const grid = tableGrid(t);
    let h = -1;
    for (let i = 0; i < Math.min(2, grid.length); i++) if (grid[i].some(isCol)) h = i;
    if (h < 0) continue;
    const headText = grid.slice(0, h + 1).map((r) => r.map((c) => c?.text ?? '').join(' | ')).join(' || ');
    if (/\bwins\b/i.test(headText)) continue; // "Wins | Driver | Years" summary tables
    if (tableFilter && !tableFilter.test(headText)) continue;
    const pcols = [];
    grid[h].forEach((c, i) => { if (isCol(c)) pcols.push(i); });
    const rankCol = grid[h].findIndex((c) => c?.th && /^(rank|pos\.?|position)$/i.test(c.text));
    for (const row of grid.slice(h + 1)) {
      if (!row.some((c) => c && !c.th)) continue; // header/sub-header rows
      if (rankCol >= 0 && !/^1(st)?\.?$/i.test(row[rankCol]?.text ?? '')) continue;
      const year = Number(/\b(18|19|20)\d{2}\b/.exec(row[0]?.text ?? '')?.[0]);
      if (!year) continue;
      if ((from && year < from) || (to && year > to)) continue;
      for (const c of pcols) {
        const cell = row[c];
        if (!cell || cell.th) continue;
        const p = firstPerson(cell.html);
        if (p) { out.push(p); rows += 1; if (year < firstYear) firstYear = year; }
      }
    }
  }
  return { answers: union(out), rows, firstYear };
}

// Linked page titles are often redirects ("Massimo Biasion" -> "Miki Biasion"); they get
// almost no pageviews and would duplicate the canonical answer. One batched query per 50
// titles maps them to the target; the answer takes the canonical name, the old name stays
// as an alias, and union merges by title. On failure the titles are left as they are.
const redirectCache = new Map(); // title -> canonical title
export async function canonicalize(src, answers) {
  const todo = [...new Set(answers.filter((a) => a.wiki && !redirectCache.has(a.wiki)).map((a) => a.wiki))];
  for (let i = 0; i < todo.length; i += 50) {
    const batch = todo.slice(i, i + 50);
    try {
      const d = await src.json(`https://en.wikipedia.org/w/api.php?action=query&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(batch.join('|'))}`);
      const norm = new Map((d?.query?.normalized ?? []).map((x) => [x.from, x.to]));
      const redir = new Map((d?.query?.redirects ?? []).map((x) => [x.from, x.to]));
      for (const t of batch) {
        let c = norm.get(t) ?? t;
        c = redir.get(c) ?? c;
        redirectCache.set(t, fixTitle(c) || c);
      }
    } catch { /* keep titles unresolved */ }
  }
  return applyCanonical(answers, (t) => redirectCache.get(t) ?? t);
}

// Rename answers whose title maps to another canonical title, then merge.
export function applyCanonical(answers, canon) {
  return union(answers.map((a) => {
    if (!a.wiki) return a;
    const c = canon(a.wiki);
    if (c === a.wiki) return a;
    const answer = baseName(c);
    return { ...a, wiki: c, answer, aliases: [...new Set([...(a.aliases || []), a.answer, ...nameAliases(answer)])].filter((x) => x !== answer) };
  }));
}

// All article links in one column of the first table whose header matches `header`
// (e.g. the cars of the WRC champions table); unlinked cells give their text. With
// `firstOnly` only the first link of each cell counts: a champions table lists the car of
// most of the season first and a mid-season switch after it (1984: "Audi Quattro A2,
// Audi Sport Quattro S1"; the A2 won the title).
export async function columnItems(src, page, header, col, { min = 8, firstOnly = false } = {}) {
  return parseColumnItems(await pageHtml(src, page), page, header, col, { min, firstOnly });
}
export function parseColumnItems(html, page, header, col, { min = 8, firstOnly = false } = {}) {
  for (const t of html.match(/<table[\s\S]*?<\/table>/g) ?? []) {
    const grid = tableGrid(t);
    if (!grid.length || !header.test(grid[0].map((c) => c?.text ?? '').join(' | '))) continue;
    const ci = grid[0].findIndex((c) => c?.th && col.test(c.text));
    if (ci < 0) continue;
    const out = [];
    for (const row of grid.slice(1)) {
      const cell = row[ci];
      if (!cell || cell.th || !cell.origin || BAD_CELL.test(cell.text)) continue;
      const html2 = cell.html.replace(/<img[^>]*>/g, '');
      // A section link ("Fiat_131#The_131_as_a_rally_car") is kept, marked `section`.
      const links = [...html2.matchAll(/<a href="\/wiki\/([^"#?]+)(#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g)]
        .map((m) => { try { return { title: decodeURIComponent(m[1]).replace(/_/g, ' '), text: stripTags(m[3]), ...(m[2] ? { section: true } : {}) }; } catch { return null; } })
        .filter((l) => l && l.text && !NAMESPACE.test(l.title));
      if (links.length) out.push(...(firstOnly ? links.slice(0, 1) : links));
      else if (cell.text && !BAD_TEXT.test(cell.text.replace(/\d/g, ''))) out.push({ text: cell.text });
    }
    if (out.length < min) throw new Error(`rally: only ${out.length} items in ${page} column ${col}`);
    return out;
  }
  throw new Error(`table not found on ${page}: ${header}`);
}

// Distinct human winners of a rally's editions on Wikidata. Editions that list several
// winners (class winners are mixed in on some items) are skipped.
export async function wikidataWinners(src, qid, { beforeYear, fromYear } = {}) {
  const conds = [];
  if (beforeYear) conds.push(`xsd:integer(SUBSTR(?el,1,4)) < ${Number(beforeYear)}`);
  if (fromYear) conds.push(`xsd:integer(SUBSTR(?el,1,4)) >= ${Number(fromYear)}`);
  const yearFilter = conds.length ? `?e rdfs:label ?el. FILTER(LANG(?el)="en" && ${conds.join(' && ')})` : '';
  const rows = await src.sparql(`
    SELECT ?w ?article ?sl ?label (GROUP_CONCAT(DISTINCT ?alt; separator="|") AS ?alts) WHERE {
      ?e wdt:P31 wd:Q101246533; wdt:P3450 wd:${qid}; wdt:P1346 ?w.
      ?w wdt:P31 wd:Q5; wikibase:sitelinks ?sl.
      FILTER NOT EXISTS { ?e wdt:P1346 ?w2. FILTER(?w2 != ?w) }
      OPTIONAL { ?w rdfs:label ?label. FILTER(LANG(?label) = "en") }
      OPTIONAL { ?w skos:altLabel ?alt. FILTER(LANG(?alt) = "en") }
      ${yearFilter}
      ${WIKI_ARTICLE}
    } GROUP BY ?w ?article ?sl ?label`);
  return toAnswers(rows, src);
}

// Overall winners of a rally: the article's winners tables (required, the complete list)
// united with Wikidata edition winners (optional, adds sitelinks). `page` is the article.
export async function rallyWinners(src, { qid, page, tables, beforeYear, fromYear, earliest } = {}) {
  const [wp, wd] = await Promise.all([
    pageWinners(src, page, { tables, earliest, from: fromYear, to: beforeYear ? beforeYear - 1 : undefined }),
    qid ? wikidataWinners(src, qid, { beforeYear, fromYear }).catch(() => []) : [],
  ]);
  return union(wp, wd);
}

// Aliases for a car model name: trailing spec tokens removed ("Lancia Delta HF 4WD" ->
// "Lancia Delta") and the same names without the make ("Delta"). Digit-only names
// ("205") are never aliases.
const CAR_TRIM = /^(HF|WRC|Rally1|S1|E2|A1|A2|16V|4WD|ST\d+|\d{4}|Integrale|Evolution|Turbo|T16|16|Abarth|GT-Four|Group|A|B|Twin-Cam|555|II|III|IV|V|VI|R|N|SC|RS|RS1800|RS1700T|400|4TC|Trophée)$/i;
// Spec tokens inside a name that players leave out ("Lancia Delta HF Integrale" ->
// "Lancia Delta Integrale").
const CAR_MID = /^(HF|GR)$/;
export function carAliases(name) {
  const base = baseName(name);
  const forms = [base];
  const t0 = base.split(/\s+/);
  const mid = t0.filter((t, i) => !(i > 0 && i < t0.length - 1 && CAR_MID.test(t)));
  if (mid.length < t0.length) forms.push(mid.join(' '));
  for (const f of [...forms]) {
    const t = f.split(/\s+/);
    while (t.length > 2 && CAR_TRIM.test(t[t.length - 1])) { t.pop(); forms.push(t.join(' ')); }
  }
  const out = new Set(forms);
  for (const f of forms) {
    const t = f.split(/\s+/);
    if (t.length > 1) out.add(t.slice(1).join(' '));
  }
  out.delete(name);
  return [...out].filter((a) => a.replace(/[^\p{L}\p{N}]/gu, '').length >= 3 && !/^[\d\s-]+$/.test(a));
}
