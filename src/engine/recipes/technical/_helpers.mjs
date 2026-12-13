// Shared helpers for the technical group: Wikipedia-category based answer sets.
// Category membership is noisy, so every recipe passes explicit exclusion sets/regexes.
// All technical recipes set `surnameAliases: false`: their answers are things, not people,
// so a last word such as "engine", "angle" or "India" must never become an alias.

// Titles of one category (depth 0).
export const members = (src, cat, limit = 500) => src.wiki.categoryMembers(cat, { depth: 0, limit });

// Fetch several categories in parallel (the per-host throttle in sources.mjs caps concurrency);
// returns one title array per category, in input order.
export const membersAll = (src, cats, limit = 500) => Promise.all(cats.map((c) => members(src, c, limit)));

// Fetch several categories sequentially and merge the distinct titles.
export async function titlesFrom(src, cats, { limit = 500 } = {}) {
  const seen = new Set();
  for (const c of cats) for (const t of await members(src, c, limit)) seen.add(t);
  return [...seen];
}

// tire <-> tyre spelling variant of a title ("Tyre wall" -> "Tire wall"), or undefined.
export function spellVariant(s) {
  if (/\btyres?\b/i.test(s)) return s.replace(/\btyre(s?)\b/gi, (m, p) => (m[0] === 'T' ? 'Tire' : 'tire') + p);
  if (/\btires?\b/i.test(s)) return s.replace(/\btire(s?)\b/gi, (m, p) => (m[0] === 'T' ? 'Tyre' : 'tyre') + p);
  return undefined;
}

// Turn titles into RawAnswers. `exclude` (Set of titles) and `keep` (optional predicate) filter;
// `rename(title)` gives the displayed answer; `aliases` maps title -> extra aliases.
export function toAnswers(titles, { exclude = new Set(), keep = () => true, rename = (t) => t, aliases = {} } = {}) {
  const out = [];
  for (const t of titles) {
    if (exclude.has(t) || !keep(t)) continue;
    const answer = rename(t);
    const al = new Set(aliases[t] ?? []);
    if (answer !== t) al.add(t);
    for (const x of [answer, ...al]) { const v = spellVariant(x); if (v) al.add(v); }
    al.delete(answer);
    out.push({ answer, aliases: [...al], wiki: t });
  }
  return out;
}
