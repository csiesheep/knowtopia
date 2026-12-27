// 全部頁面 → Map(檔案路徑, HTML)。建置和字型工具共用。
import { ISLES, SITES, TAGS, isleOf, live, withTag } from '../shared/data.js';
import { SPOKEN } from '../shared/words.js';
import { ORIGIN } from './html.js';
import * as pages from './pages.js';

/** 整理過的站：卡片、搜尋、書籤用得到的欄位。shots：{ [id]: { wide, tall } }。 */
export const viewer = (shots) => (s) => {
  const { id, name, url, oldUrls, line, tags, aliases, author, can, forms, langs, mobile, off } = s;
  return { id, name, url, oldUrls, line, tags, aliases, author, can, forms, langs, mobile, off, isle: isleOf(s).slug, ...shots[id] };
};
export const slugs = Object.fromEntries(TAGS.map((t) => [t.name, t.slug]));

export function render(a) {
  const out = new Map([['index.html', pages.home(a)]]);
  for (const t of TAGS) if (withTag(t.name).length) out.set(`tag/${t.slug}/index.html`, pages.tag(a, t));
  for (const s of live) out.set(`site/${s.id}/index.html`, pages.site(a, s));
  out.set('isles/index.html', pages.isleMap(a));
  out.set('my/index.html', pages.my(a));
  out.set('404.html', pages.notFound(a));
  return out;
}

/** share：每個站的預覽圖，讓圖片搜尋也找得到。 */
export const sitemap = (share = {}) => {
  const day = (s) => s.updated || s.added, newest = (list) => list.map(day).sort().at(-1);
  const rows = [['/', newest(live)], ...TAGS.filter((t) => withTag(t.name).length).map((t) => [`/tag/${t.slug}/`, newest(withTag(t.name))]),
    ...live.map((s) => [`/site/${s.id}/`, day(s), share[s.id]]), ['/isles/', newest(live)]];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows.map(([p, d, img]) => `<url><loc>${ORIGIN}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${img ? `<image:image><image:loc>${ORIGIN}${img}</image:loc></image:image>` : ''}</url>`).join('\n')}\n</urlset>\n`;
};

/** 用標題字型的字：站名、h1 到 h3、class 有 d 的，加上瀏覽器程式會寫的。 */
export function displayChars(htmls) {
  const text = [...SPOKEN, ...ISLES.map((i) => i.name), ...SITES.map((s) => s.name)];
  for (const h of htmls) {
    for (const m of h.matchAll(/<(h1|h2|h3)\b[^>]*>(.*?)<\/\1>/gs)) text.push(m[2]);
    for (const m of h.matchAll(/<(\w+) [^>]*class="(?:[^"]* )?d(?: [^"]*)?"[^>]*>(.*?)<\/\1>/gs)) text.push(m[2]);
  }
  const plain = text.join('').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s/g, '');
  return [...new Set(plain)].sort().join('');
}
