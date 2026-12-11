// Jolpica constructor table -> RawAnswers.
export async function constructorAnswers(src, path) {
  const mr = await src.jolpica(path);
  const out = [];
  for (const c of mr?.ConstructorTable?.Constructors ?? []) {
    out.push({ answer: c.name, wiki: c.url ? src.wiki.titleFromUrl(c.url) : undefined });
  }
  return out;
}
