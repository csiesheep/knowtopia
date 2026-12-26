// 搜尋：全形半形、大小寫、繁簡視為相同。在瀏覽器裡跑。
const KEEP = /[\p{L}\p{N}]/u;
/** t2s：繁字 → 簡字的 Map。兩邊都折成簡體再比。 */
export function fold(s, t2s) {
  let out = '';
  for (const c of String(s).normalize('NFKC').toLowerCase()) { const d = t2s.get(c) || c; if (KEEP.test(d)) out += d; }
  return out;
}

export function makeIndex(sites, t2s) {
  const f = (s) => fold(s, t2s);
  return {
    t2s,
    rows: sites.map((s) => ({
      id: s.id, name: f(s.name), alias: (s.aliases || []).map(f), tags: s.tags.map(f),
      rest: [s.line, s.author || '', ...(s.can || [])].map(f),
    })),
  };
}

const has = (list, q) => list.some((x) => x.includes(q));
const rank = (r, q) => (r.name === q ? 0 : r.name.includes(q) ? 1 : has(r.alias, q) ? 2 : has(r.tags, q) ? 3 : has(r.rest, q) ? 4 : 9);

/** 空白隔開的每個詞都要符合。回 id，最像的在前；沒打字 → 全部，原順序。 */
export function search({ rows, t2s }, query) {
  const terms = String(query).trim().split(/\s+/).map((w) => fold(w, t2s)).filter(Boolean);
  if (!terms.length) return String(query).trim() ? [] : rows.map((r) => r.id);
  return rows.map((r) => ({ id: r.id, at: Math.max(...terms.map((q) => rank(r, q))) }))
    .filter((r) => r.at < 9).sort((a, b) => a.at - b.at).map((r) => r.id);
}

export const parseT2S = (text) => new Map(text.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t')));
