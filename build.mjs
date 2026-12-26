// 產生 dist/（公開網站）和 dist-admin/（管理頁）。資料有錯、標題缺字就停下來。
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ISLES, SITES, TAGS, checkData, live } from './src/shared/data.js';
import { fold, parseT2S } from './src/shared/search.js';
import { displayChars, render, sitemap } from './src/site/render.js';

const at = (p) => path.join(import.meta.dirname, p);
const read = (p) => readFileSync(at(p), 'utf8');
const put = (p, data) => { mkdirSync(path.dirname(at(p)), { recursive: true }); writeFileSync(at(p), data); };
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10);
const stop = (title, list) => { console.error(`${title}\n${list.map((x) => '- ' + x).join('\n')}`); process.exit(1); };

const bad = checkData({ has: (p) => existsSync(at('data/' + p)) });
if (bad.length) stop('網站資料有問題：', bad);
for (const d of ['dist', 'dist-admin']) rmSync(at(d), { recursive: true, force: true });

/** 檔名帶內容雜湊，瀏覽器可以永久快取。 */
const asset = (base, name, data) => { const [stem, ext] = [path.parse(name).name, path.extname(name)]; const p = `${base}/${stem}-${hash(data)}${ext}`; put(p, data); return '/' + p.split('/').slice(1).join('/'); };

// 截圖
const shots = {};
for (const s of SITES) {
  if (!existsSync(at(`data/shots/${s.id}.webp`))) continue;
  shots[s.id] = { webp: asset('dist/shots', `${s.id}.webp`, readFileSync(at(`data/shots/${s.id}.webp`))) };
  if (!s.off) shots[s.id].jpg = asset('dist/shots', `${s.id}.jpg`, readFileSync(at(`data/shots/${s.id}.jpg`)));
}

// 給瀏覽器程式的資料：只帶用得到的欄位；繁簡對照只留折成簡體後資料裡有的字（資料寫「台」，也要認得「臺」）
const t2s = parseT2S(read('data/t2s.txt'));
const corpus = new Set([...JSON.stringify(SITES) + JSON.stringify(TAGS)].map((c) => t2s.get(c) || c));
const pairs = [...t2s].filter(([, b]) => corpus.has(b));
const slim = [...live, ...SITES.filter((s) => s.off)].map(({ id, name, url, oldUrls, line, tags, aliases, author, can, forms, langs, mobile, off }) => ({ id, name, url, oldUrls, line, tags, aliases, author, can, forms, langs, mobile, off, shot: shots[id]?.webp }));
const virtual = {
  name: 'data', setup(b) {
    b.onResolve({ filter: /^virtual:data$/ }, () => ({ path: 'data', namespace: 'v' }));
    b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: `export const SITES=${JSON.stringify(slim)};export const T2S=${JSON.stringify(pairs.flat().join(''))};export const ISLES=${JSON.stringify(ISLES)};` }));
  },
};
const bundle = async (entry) => (await build({ entryPoints: [at(entry)], bundle: true, minify: true, write: false, format: 'esm', target: ['es2020', 'safari15'], charset: 'utf8', legalComments: 'none', plugins: [virtual] })).outputFiles[0].text;
const css = async (text) => (await build({ stdin: { contents: text, loader: 'css' }, minify: true, write: false, target: ['safari15'] })).outputFiles[0].text;
const tagColors = ISLES.map((i) => `.t-${i.slug} span{background:${i.color}}`).join('');

const font = readFileSync(at('assets/huninn.woff2'));
const svg = Object.fromEntries([...ISLES.map((i) => i.slug), 'next'].map((n) => [n, read(`data/isles/${n}.svg`).trim().replace(' xmlns="http://www.w3.org/2000/svg"', '')]));
const fontUrl = asset('dist/assets', 'huninn.woff2', font);
const a = {
  shots, isles: svg, font: fontUrl,
  css: asset('dist/assets', 'site.css', await css(read('src/site/styles.css').replace('FONT', fontUrl) + tagColors)),
  noscript: asset('dist/assets', 'noscript.css', await css(read('src/site/noscript.css'))),
  js: asset('dist/assets', 'site.js', await bundle('src/client/app.js')),
  icon: asset('dist/assets', 'icon.svg', read('assets/icon.svg')),
  touch: asset('dist/assets', 'touch.png', await sharp(Buffer.from(read('assets/icon.svg').replace(' rx="14"', '')), { density: 300 }).resize(180, 180).png().toBuffer()),
  og: asset('dist/assets', 'og.jpg', readFileSync(at('assets/og.jpg'))),
};
const pages = render(a);
for (const [p, html] of pages) put('dist/' + p, html);

// 管理頁：同樣的字型，放在 /knowtopia/ 底下
const adminFont = asset('dist-admin/knowtopia', 'huninn.woff2', font);
const adminHtml = read('src/admin-page/index.html')
  .replace('CSS', asset('dist-admin/knowtopia', 'admin.css', await css(read('src/admin-page/admin.css').replace('FONT', adminFont))))
  .replace('JS', asset('dist-admin/knowtopia', 'admin.js', await bundle('src/admin-page/admin.js')));
put('dist-admin/knowtopia/index.html', adminHtml);
put('dist-admin/_headers', read('admin/_headers'));

const missing = [...displayChars([...pages.values(), adminHtml])].filter((c) => !read('assets/huninn.txt').includes(c));
if (missing.length) stop('標題字型少了這些字，請執行 node tools/font.mjs：', [missing.join('')]);

put('dist/sitemap.xml', sitemap());
copyFileSync(at('assets/robots.txt'), at('dist/robots.txt'));
copyFileSync(at('assets/_headers'), at('dist/_headers'));
console.log(`${live.length} 個站，${pages.size} 頁，程式 ${(readFileSync(at('dist' + a.js)).length / 1024).toFixed(0)} KB，樣式 ${(readFileSync(at('dist' + a.css)).length / 1024).toFixed(0)} KB，字型 ${(font.length / 1024).toFixed(0)} KB`);
