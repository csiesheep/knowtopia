// 全部頁面 → Map(檔案路徑, HTML)。建置和字型工具共用。
import { ISLES, TAGS, live, withTag } from '../shared/data.js';
import { SPOKEN } from '../shared/words.js';
import { ORIGIN } from './html.js';
import * as pages from './pages.js';

export function render(a) {
  const out = new Map([['index.html', pages.home(a)]]);
  for (const t of TAGS) if (withTag(t.name).length) out.set(`tag/${t.slug}/index.html`, pages.tag(a, t));
  for (const s of live) out.set(`site/${s.id}/index.html`, pages.site(a, s));
  out.set('bookmarks/index.html', pages.bookmarks(a));
  out.set('recommend/index.html', pages.recommend(a));
  out.set('404.html', pages.notFound(a));
  return out;
}

export const sitemap = () => {
  const newest = (list) => list.map((s) => s.added).sort().at(-1);
  const rows = [['/', newest(live)], ...TAGS.filter((t) => withTag(t.name).length).map((t) => [`/tag/${t.slug}/`, newest(withTag(t.name))]),
    ...live.map((s) => [`/site/${s.id}/`, s.added]), ['/recommend/', null]];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map(([p, d]) => `<url><loc>${ORIGIN}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
};

/** 用標題字型的字：h1、h2、class 有 d 的、島上的字，加上瀏覽器程式會寫的。 */
export function displayChars(htmls) {
  const text = [...SPOKEN, ...ISLES.map((i) => i.name)];
  for (const h of htmls) {
    for (const m of h.matchAll(/<(h1|h2)\b[^>]*>(.*?)<\/\1>/gs)) text.push(m[2]);
    for (const m of h.matchAll(/<(\w+) [^>]*class="(?:[^"]* )?d(?: [^"]*)?"[^>]*>(.*?)<\/\1>/gs)) text.push(m[2]);
    for (const m of h.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)) text.push(m[1]);
  }
  const plain = text.join('').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s/g, '');
  return [...new Set(plain)].sort().join('');
}
