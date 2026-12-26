// 書籤的匯出與匯入。純函式，不碰瀏覽器。
import { normUrl } from './url.js';

export const toCode = (ids) => 'KT1:' + ids.join(',');

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[k] || "'");

/** 瀏覽器通用的書籤檔，Chrome、Safari、Firefox、Edge 都能匯入。 */
export function toFile(sites) {
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3>知識烏托邦</H3>
    <DL><p>
${sites.map((s) => `        <DT><A HREF="${esc(s.url)}">${esc(s.name)}</A>\n`).join('')}    </DL><p>
</DL><p>
`;
}

/** 代碼 → { ids }，書籤檔 → { urls }，都不是 → null。 */
export function readImport(text) {
  if (typeof text !== 'string') return null;
  if (/<!DOCTYPE\s+NETSCAPE-Bookmark-file/i.test(text.slice(0, 2000))) {
    return { urls: [...text.matchAll(/<A\s[^>]*?HREF\s*=\s*"([^"]*)"/gi)].map((m) => unesc(m[1])) };
  }
  const code = text.normalize('NFKC').match(/KT1\s*:([a-z0-9\-,\s]*)/i);
  if (!code) return null;
  return { ids: code[1].toLowerCase().split(/[,\s]+/).filter(Boolean) };
}

/** 只增加：原本的順序不動，新的接在後面。byId、byUrl 只放上架中的站。 */
export function merge(current, parsed, byId, byUrl) {
  const next = [...current], have = new Set(current), seen = new Set(), added = [];
  let had = 0, unknown = 0;
  for (const raw of parsed.ids || parsed.urls) {
    const key = parsed.ids ? raw : normUrl(raw);
    const site = parsed.ids ? byId.get(raw) : byUrl.get(key);
    const mark = site ? site.id : key ?? raw;
    if (seen.has(mark)) continue;
    seen.add(mark);
    if (!site) unknown++;
    else if (have.has(site.id)) had++;
    else { next.push(site.id); added.push(site.id); }
  }
  return { next, added, had, unknown };
}
