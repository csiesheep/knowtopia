import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { TAGS, live, withTag } from '../src/shared/data.js';

const dist = path.join(import.meta.dirname, '../dist');
const files = readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(files.map((f) => [f, readFileSync(path.join(dist, f), 'utf8')]));
const there = (url) => { const p = url.split(/[?#]/)[0]; return existsSync(path.join(dist, p.endsWith('/') ? p + 'index.html' : p)); };

test('每個站、每個用到的標籤都有自己的頁', () => {
  for (const s of live) assert.ok(html[`site/${s.id}/index.html`], s.id);
  for (const t of TAGS) assert.equal(Boolean(html[`tag/${t.slug}/index.html`]), withTag(t.name).length > 0, t.name);
});
test('每一頁有標題、說明、預覽圖，站內連結都打得開', () => {
  const seen = new Set();
  for (const [f, h] of Object.entries(html)) {
    const title = h.match(/<title>([^<]+)/)[1];
    assert.ok(!seen.has(title), `標題重複 ${title}`); seen.add(title);
    assert.match(h, /<meta name="description" content="[^"]{8,}">/, f);
    assert.equal((h.match(/<h1/g) || []).length, 1, f);
    assert.ok(there(new URL(h.match(/og:image" content="([^"]+)"/)[1]).pathname), f);
    for (const [, url] of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.ok(there(url), `${f} → ${url}`);
    assert.doesNotMatch(h, / style="|undefined|\[object/, f); // 安全規則會擋掉行內樣式
  }
});
test('搜尋引擎看得到的頁都在 sitemap，書籤和找不到的頁不在', () => {
  const map = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
  for (const [f, h] of Object.entries(html)) {
    const canonical = h.match(/rel="canonical" href="([^"]+)"/)?.[1];
    if (canonical) assert.ok(map.includes(`<loc>${canonical}</loc>`), f); else assert.match(h, /content="noindex"/, f);
  }
  assert.ok(!map.includes('bookmarks'));
});
test('robots.txt 列出同一個網域的四份 sitemap', () => {
  const robots = readFileSync(path.join(dist, 'robots.txt'), 'utf8');
  for (const p of ['', 'fortune/', 'usanp/', '3dwiki/']) assert.ok(robots.includes(`Sitemap: https://knowtopia.csiesheep.com/${p}sitemap.xml`));
});
test('沒有 JavaScript 也讀得到每個站的介紹和連結', () => {
  for (const s of live) {
    assert.ok(html['index.html'].includes(s.line), s.id);
    assert.ok(html[`site/${s.id}/index.html`].includes(`href="${s.url.replace(/&/g, '&amp;')}"`), s.id);
  }
});
test('打包進網站的繁簡對照：資料沒寫到的異體字也認得', () => {
  const js = readFileSync(path.join(dist, 'assets', readdirSync(path.join(dist, 'assets')).find((f) => f.endsWith('.js'))), 'utf8');
  assert.ok(js.includes('註注'), '搜「註音」要找得到「注音」');
});
