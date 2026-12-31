import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { COVERS, ISLES, TAGS, live, startUrl, withTag } from '../src/shared/data.js';
import { facts } from '../src/site/pages.js';
import { cover } from '../tools/shot.mjs';
import { body, pick } from '../tools/indexnow.mjs';

const dist = path.join(import.meta.dirname, '../dist');
const files = readdirSync(dist, { recursive: true }).map((f) => f.replaceAll(path.sep, '/')).filter((f) => f.endsWith('.html'));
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
    assert.ok(there(new URL(h.match(/og:image" content="([^"]+)"/)[1]).pathname), f); assert.match(h, /og:image:alt" content="[^"]{4,}"/, f);
    for (const [, url] of h.matchAll(/(?:href|src|srcset)="(\/[^"]*)"/g)) assert.ok(there(url), `${f} → ${url}`);
    assert.doesNotMatch(h, / style="|undefined|\[object/, f); // 安全規則會擋掉行內樣式
  }
});
test('島直接畫在頁面裡：零件的編號不重複，小船最多一艘，每座島只出現一次', () => {
  for (const [f, h] of Object.entries(html)) {
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${f} 有重複的 id`);
    for (const [, id] of h.matchAll(/(?:href="#|url\(#)([\w-]+)/g)) assert.ok(ids.includes(id), `${f} 找不到 #${id}`);
    assert.ok((h.match(/class="boat"/g) || []).length <= 1, f);
    const isles = [...h.matchAll(/data-isle="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(isles).size, isles.length, f);
  }
  assert.equal(html['isles/index.html'], undefined, '「全部的島」拿掉了');
  for (const h of Object.values(html)) assert.ok(/data-reef/.test(h), '每一頁都有「換島」');
});
test('搜尋引擎看得到的頁都在 sitemap，書籤和找不到的頁不在', () => {
  const map = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
  for (const [f, h] of Object.entries(html)) {
    const canonical = h.match(/rel="canonical" href="([^"]+)"/)?.[1];
    if (canonical) assert.ok(map.includes(`<loc>${canonical}</loc>`), f); else assert.match(h, /content="noindex"/, f);
  }
  assert.ok(!map.includes('bookmarks')); assert.ok(!map.includes('recommend'), '推薦搬進「我的」了');
});
test('搜尋引擎讀的：標題有別人會搜的詞、說明不重複、結構化資料讀得懂而且跟畫面一致', async () => {
  const said = new Set();
  for (const [f, h] of Object.entries(html)) {
    if (h.includes('content="noindex"')) { assert.ok(!h.includes('ld+json'), f); continue; }
    const title = h.match(/<title>([^<]+)/)[1], desc = h.match(/name="description" content="([^"]*)"/)[1];
    assert.ok([...title].length <= 42, `${f} 標題 ${[...title].length} 字`); assert.ok([...desc].length >= 40, `${f} 說明 ${[...desc].length} 字`);
    assert.ok(!said.has(desc), f); said.add(desc);
    const graph = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'], trail = graph.find((x) => x['@type'] === 'BreadcrumbList');
    for (const x of [...(trail?.itemListElement || []).map((x) => x.item), ...graph.flatMap((x) => (x.itemListElement || x.mainEntity?.itemListElement || []).map((y) => y.url)).filter(Boolean)]) assert.ok(there(new URL(x).pathname), `${f} → ${x}`);
    if (f !== 'index.html') assert.equal(trail.itemListElement.at(-1).item, h.match(/rel="canonical" href="([^"]+)"/)[1], f);
  }
  for (const s of live) {
    const h = html[`site/${s.id}/index.html`]; assert.ok(h.includes(`<title>${s.name}：${s.key}｜`), s.id);
    for (const x of s.more) assert.ok(h.includes(x), s.id); for (const [name, to] of s.start || []) assert.ok(h.includes(`href="${startUrl(s, to).replace(/&/g, '&amp;')}"`), name);
    const { width, height } = await sharp(path.join(dist, new URL(h.match(/og:image" content="([^"]+)"/)[1]).pathname)).metadata(); assert.ok(h.includes(`og:image:width" content="${width}"`) && h.includes(`og:image:height" content="${height}"`), s.id);
  }
  const ico = readFileSync(path.join(dist, 'favicon.ico')); assert.equal(ico.readUInt16LE(2), 1); assert.equal(ico.readUInt16LE(4), 3);
  for (const [i, s] of [16, 32, 48].entries()) { const o = 6 + 16 * i, from = ico.readUInt32LE(o + 12); assert.equal(ico[o], s); assert.equal((await sharp(ico.subarray(from, from + ico.readUInt32LE(o + 8))).metadata()).width, s); }
  const touch = readdirSync(path.join(dist, 'assets')).find((f) => f.startsWith('touch-')); assert.ok(touch); assert.ok((await sharp(path.join(dist, 'assets', touch)).stats()).isOpaque, '主畫面圖示的四個角不能透明');
  const map = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8'); for (const [, img] of map.matchAll(/<image:loc>([^<]+)/g)) assert.ok(there(new URL(img).pathname), img); assert.equal((map.match(/<image:loc>/g) || []).length, live.length);
});
test('每一頁最下面都有聯絡信箱', () => {
  for (const [f, h] of Object.entries(html)) assert.match(h, /<footer[^]*小羊工作室[^]*href="mailto:csiesheep\.games@gmail\.com"[^]*<\/footer>/, f);
});

test('robots.txt 列出同一個網域的四份 sitemap', () => {
  const robots = readFileSync(path.join(dist, 'robots.txt'), 'utf8');
  for (const p of ['', 'fortune/', 'usanp/', '3dwiki/']) assert.ok(robots.includes(`Sitemap: https://knowtopia.csiesheep.com/${p}sitemap.xml`));
});
test('IndexNow：確認檔的內容就是檔名；只送 sitemap 裡夠新的頁', () => {
  const key = readFileSync(path.join(dist, '../assets/indexnow.txt'), 'utf8'); assert.match(key, /^[0-9a-f]{32}$/);
  assert.equal(readFileSync(path.join(dist, key + '.txt'), 'utf8'), key);
  const xml = '<url><loc>https://knowtopia.csiesheep.com/</loc><lastmod>2026-12-31</lastmod></url><url><loc>https://knowtopia.csiesheep.com/tag/math/</loc><lastmod>2026-12-20</lastmod></url><url><loc>https://knowtopia.csiesheep.com/x/</loc></url>';
  assert.deepEqual(pick(xml, '2026-12-30'), ['https://knowtopia.csiesheep.com/']); assert.equal(pick(xml).length, 3);
  const map = readFileSync(path.join(dist, 'sitemap.xml'), 'utf8'); assert.equal(pick(map).length, (map.match(/<loc>/g) || []).length);
  assert.deepEqual(body(key, ['a']), { host: 'knowtopia.csiesheep.com', key, keyLocation: `https://knowtopia.csiesheep.com/${key}.txt`, urlList: ['a'] });
});
test('沒有 JavaScript 也讀得到每個站的介紹和連結', () => {
  for (const s of live) {
    assert.ok(html['index.html'].includes(s.line), s.id);
    assert.ok(html[`site/${s.id}/index.html`].includes(`href="${s.url.replace(/&/g, '&amp;')}"`), s.id);
  }
});
test('打包進網站的繁簡對照：資料沒寫到的異體字也認得', () => {
  const js = readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(path.join(dist, 'assets', f), 'utf8')).join('');
  assert.ok(js.includes('註注'), '搜「註音」要找得到「注音」');
});
test('每張卡片都有直接打開的連結，封面有寬窄兩張', () => {
  for (const s of live) {
    const c = html['index.html'].split(`data-site="${s.id}"`)[1].split('</article>')[0];
    assert.ok(c.includes(`href="${s.url.replace(/&/g, '&amp;')}" target="_blank" rel="noopener" data-out="${s.id}"`), s.id);
    assert.match(c, new RegExp(`srcset="/shots/${s.id}-tall-[^"]+webp"[^]*src="/shots/${s.id}-wide-[^"]+webp"`));
  }
});
test('介紹頁的兩行字，作者或語言只有一種也通順', () => {
  assert.deepEqual(facts({ cost: '免費，不用登入', mobile: true, author: '小羊', langs: ['中文', '英文'] }), ['免費，不用登入。手機可以用。', '小羊做的，有中文和英文。']);
  assert.deepEqual(facts({ cost: '免費', mobile: false, langs: ['英文'] }), ['免費。用電腦看比較好。', '英文介面。']);
  assert.equal(facts({ cost: '免費', mobile: true, author: '某校', langs: ['中文', '英文', '日文'] })[1], '某校做的，有中文、英文和日文。');
});
test('封面照座標切，圖比較大時跟著放大', async () => {
  // 1280×720 的畫面裡，(300,100) 開始有一塊 160×100 的紅色；用兩倍大的圖切，要剛好整塊都是紅的
  const red = await sharp({ create: { width: 320, height: 200, channels: 3, background: '#f00' } }).png().toBuffer();
  const page = await sharp({ create: { width: 2560, height: 1440, channels: 3, background: '#fff' } }).composite([{ input: red, left: 600, top: 200 }]).png().toBuffer();
  const { data, info } = await sharp(await cover(page, [300, 100, 160], COVERS.wide)).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [960, 600]);
  for (const at of [0, info.width - 1, (info.height - 1) * info.width, info.height * info.width - 1]) assert.ok(data[at * info.channels] > 240 && data[at * info.channels + 1] < 20, '四個角都是紅的');
});
