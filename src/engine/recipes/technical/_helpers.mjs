// Shared helpers for the technical group: Wikipedia-category based answer sets.
// Category membership is noisy, so every recipe passes explicit exclusion sets/regexes.

// Fetch several categories (depth 0) sequentially and merge the distinct titles.
export async function titlesFrom(src, cats, { limit = 500 } = {}) {
  const seen = new Set();
  for (const c of cats) {
    for (const t of await src.wiki.categoryMembers(c, { depth: 0, limit })) seen.add(t);
  }
  return [...seen];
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
    out.push({ answer, aliases: [...al], wiki: t });
  }
  return out;
}
