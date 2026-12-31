// 新的、改過的頁通知 Bing（IndexNow）；台灣的 Yahoo 搜尋也用 Bing 的結果。Google 不收這個。部署完執行：
//   node tools/indexnow.mjs         只送 sitemap 裡這三天改過的頁
//   node tools/indexnow.mjs --all   全部送。只在第一次，或每一頁都改了的時候用
//   node tools/indexnow.mjs /tag/zhuyin/ …   只送這幾頁（改了標題、但 sitemap 的日期沒變的）
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ORIGIN } from '../src/site/html.js';

const DAY = 86400000;
/** sitemap → 要送的網址。since：YYYY-MM-DD，那天以後改過的；不給就是全部。 */
export const pick = (xml, since = '') => [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].filter(([, , day]) => !since || (day || '') >= since).map(([, url]) => url);
export const body = (key, urls) => ({ host: new URL(ORIGIN).host, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList: urls });

if (process.argv[1] === import.meta.filename) {
  const root = path.join(import.meta.dirname, '..'), key = readFileSync(path.join(root, 'assets/indexnow.txt'), 'utf8'), args = process.argv.slice(2);
  const all = pick(readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8'));
  const today = Date.now() + 8 * 3600000, since = new Date(today - 2 * DAY).toISOString().slice(0, 10);
  const urls = args.includes('--all') ? all : args.length ? args.map((p) => ORIGIN + p) : pick(readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8'), since);
  const odd = urls.filter((u) => !all.includes(u));
  if (odd.length) throw new Error('sitemap 裡沒有：' + odd.join(' '));
  if (!urls.length) { console.log('IndexNow：這三天沒有改過的頁，不用送'); process.exit(); }
  // 線上還沒有這個檔就送，Bing 會當成別人冒名
  const live = await fetch(`${ORIGIN}/${key}.txt`);
  if (!live.ok || (await live.text()).trim() !== key) throw new Error('線上還沒有 IndexNow 的確認檔，先部署');
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body(key, urls)) });
  if (r.status !== 200 && r.status !== 202) throw new Error(`IndexNow 回 ${r.status} ${(await r.text()).slice(0, 200)}`);
  console.log(`IndexNow：送了 ${urls.length} 頁（${r.status}）`);
}
