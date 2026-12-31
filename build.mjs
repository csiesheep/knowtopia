// 產生 dist/（公開網站）和 dist-admin/（管理頁）。資料有錯、標題缺字就停下來。
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ISLES, SITES, TAGS, checkData, live } from './src/shared/data.js';
import { fold, parseT2S } from './src/shared/search.js';
import { displayChars, render, sitemap, slugs, viewer } from './src/site/render.js';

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

// 封面：卡片用的寬版、窄版，和分享到社群用的整張圖
const shots = {}, share = {}, pics = {};
for (const { id, pics: says } of live) {
  shots[id] = Object.fromEntries(['wide', 'tall'].map((k) => [k, asset('dist/shots', `${id}-${k}.webp`, readFileSync(at(`data/shots/${id}-${k}.webp`)))]));
  share[id] = asset('dist/shots', `${id}.jpg`, readFileSync(at(`data/shots/${id}.jpg`)));
  const pic = (name) => asset('dist/shots', `${id}-${name}.webp`, readFileSync(at(`data/shots/${id}-${name}.webp`)));
  pics[id] = [0, ...says.map((_, i) => i + 1)].map((n) => [n ? pic(n) : shots[id].wide, pic(n + 's')]); // 介紹頁的四張圖：大圖、小圖
}
const view = viewer(shots);

// 貼紙和小動物。島的貼紙用島的插圖做，新的島不用另外畫
const darker = (hex) => '#' + [1, 3, 5].map((i) => Math.floor(parseInt(hex.slice(i, i + 2), 16) * 0.84).toString(16).padStart(2, '0')).join('');
const isleSticker = ({ slug, color }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 2 120 118"><circle cx="60" cy="64" r="53" fill="#0a3f66" opacity=".35"/><circle cx="60" cy="60" r="53" fill="#fff"/><circle cx="60" cy="60" r="46" fill="${color}"/><clipPath id="disc"><circle cx="60" cy="60" r="46"/></clipPath><path clip-path="url(#disc)" d="M78 0C102 34 98 90 62 120H120V0Z" fill="${darker(color)}"/>${read(`data/isles/${slug}.svg`).trim().replace('<svg ', '<svg x="4" y="12" width="112" height="84" ')}</svg>`;
const play = Object.fromEntries([...readdirSync(at('data/play')).filter((f) => f.endsWith('.svg')).map((f) => [f.slice(0, -4), read('data/play/' + f).trim()]), ...ISLES.map((i) => ['sticker-i-' + i.slug, isleSticker(i)])]);
// 整組放在同一個帶內容雜湊的資料夾，瀏覽器程式只要記一個路徑
const PLAY = '/play/' + hash(JSON.stringify(play));
for (const [k, svg] of Object.entries(play)) put(`dist${PLAY}/${k}.svg`, svg);

// 給瀏覽器程式的資料：只帶用得到的欄位；繁簡對照只留折成簡體後資料裡有的字（資料寫「台」，也要認得「臺」）
const t2s = parseT2S(read('data/t2s.txt'));
const corpus = new Set([...JSON.stringify(SITES) + JSON.stringify(TAGS)].map((c) => t2s.get(c) || c));
const pairs = [...t2s].filter(([, b]) => corpus.has(b));
const slim = [...live, ...SITES.filter((s) => s.off)].map(view);
const virtual = {
  name: 'data', setup(b) {
    b.onResolve({ filter: /^virtual:data$/ }, () => ({ path: 'data', namespace: 'v' }));
    b.onLoad({ filter: /.*/, namespace: 'v' }, () => ({ contents: `export const SITES=${JSON.stringify(slim)};export const T2S=${JSON.stringify(pairs.flat().join(''))};export const ISLES=${JSON.stringify(ISLES)};export const SLUGS=${JSON.stringify(slugs)};export const PLAY=${JSON.stringify(PLAY)};export const ADDED=${JSON.stringify(Object.fromEntries(live.map((s) => [s.id, s.added])))};` }));
  },
};
const js = { bundle: true, minify: true, write: false, target: ['es2020', 'safari15'], charset: 'utf8', legalComments: 'none', plugins: [virtual] };
const bundle = async (entry, format = 'esm') => (await build({ ...js, entryPoints: [at(entry)], format })).outputFiles[0].text;
/** 公開網站的程式：主要的一份，加上只有「我的」才載入的。 */
async function site() {
  const names = { entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]' }, { outputFiles } = await build({ ...js, ...names, entryPoints: { site: at('src/client/app.js') }, format: 'esm', splitting: true, outdir: at('dist/assets') });
  const all = outputFiles.map((f) => ['/assets/' + path.basename(f.path), f.text]);
  for (const [p, text] of all) put('dist' + p, text);
  const js1 = all.find(([p]) => p.startsWith('/assets/site-'));
  return { js: js1[0], my: all.filter(([p, text]) => p !== js1[0] && !js1[1].includes(`from"./${p.slice(8)}"`)).map(([p]) => p), shared: all.filter(([p]) => js1[1].includes(`from"./${p.slice(8)}"`)).map(([p]) => p) };
}
const css = async (text) => (await build({ stdin: { contents: text, loader: 'css' }, minify: true, write: false, target: ['safari15'] })).outputFiles[0].text;
// 島的顏色：標籤用原色；卡片和介紹用混了白色的淡色
const pale = (hex, k) => '#' + [1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * k).toString(16).padStart(2, '0')).join('');
const tagColors = ISLES.map((i) => `.t-${i.slug} span{background:${i.color}}.i-${i.slug}{--tint:${pale(i.color, 0.2)};--edge:${pale(i.color, 0.7)}}[data-isle=${i.slug}],.b-${i.slug} img{view-transition-name:isle-${i.slug}}`).join('');

const font = readFileSync(at('assets/huninn.woff2'));
const drawing = (n) => read(`data/isles/${n}.svg`).trim();
// 「烏」底下的浪另外畫成一層：它一直在動，跟字畫在一起的話，手機要一直重畫整個招牌
const logo = read('assets/logo.svg').trim().replace(' xmlns="http://www.w3.org/2000/svg"', ' class="logo"'), surf = logo.match(/<g id="surf".*?<\/g>/s)[0];
const fontUrl = asset('dist/assets', 'huninn.woff2', font);
const a = {
  view, slugs, share, pics, play: (name) => { if (!play[name]) throw new Error('沒有這張圖：' + name); return `${PLAY}/${name}.svg`; }, font: fontUrl,
  isles: Object.fromEntries(ISLES.map(({ slug }) => [slug, asset('dist/assets', `isle-${slug}.svg`, drawing(slug).replace('<svg ', '<svg width="212" height="159" '))])),
  art: Object.fromEntries(ISLES.map(({ slug }) => [slug, drawing(slug).replace(' xmlns="http://www.w3.org/2000/svg"', ' class="art" width="200" height="150"')])),
  logo: logo.replace(surf, '') + logo.replace(/^(<svg[^>]*>).*(<\/svg>)$/s, (_, open, close) => open.replace('class="logo', 'class="logo surf') + surf + close),
  next: asset('dist/assets', 'isle-next.svg', drawing('next')),
  css: asset('dist/assets', 'site.css', await css(read('src/site/styles.css').replace('FONT', fontUrl) + read('src/site/motion.css') + tagColors)),
  noscript: asset('dist/assets', 'noscript.css', await css(read('src/site/noscript.css'))),
  ...await site(),
  first: asset('dist/assets', 'first.js', await bundle('src/client/first.js', 'iife')),
  icon: asset('dist/assets', 'icon.svg', read('assets/icon.svg')),
  touch: asset('dist/assets', 'touch.png', await sharp(Buffer.from(read('assets/icon.svg').replace(' rx="15"', '')), { density: 300 }).resize(180, 180).png().toBuffer()),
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

put('dist/sitemap.xml', sitemap(share));
// 搜尋結果旁邊的小圖示，和不認得 SVG 圖示的瀏覽器用：16、32、48 三種大小的 PNG 裝成一個 .ico
const sizes = [16, 32, 48], dots = await Promise.all(sizes.map((s) => sharp(Buffer.from(read('assets/icon.svg')), { density: 300 }).resize(s, s).png().toBuffer())), ico = Buffer.alloc(6 + 16 * sizes.length);
ico.writeUInt16LE(1, 2); ico.writeUInt16LE(sizes.length, 4);
sizes.forEach((s, i) => { const o = 6 + 16 * i; ico[o] = ico[o + 1] = s; ico.writeUInt16LE(1, o + 4); ico.writeUInt16LE(32, o + 6); ico.writeUInt32LE(dots[i].length, o + 8); ico.writeUInt32LE(ico.length + dots.slice(0, i).reduce((n, d) => n + d.length, 0), o + 12); });
put('dist/favicon.ico', Buffer.concat([ico, ...dots]));
// IndexNow：Bing 用這個檔確認通知是網站自己送的。內容就是檔名，本來就公開
put(`dist/${read('assets/indexnow.txt')}.txt`, read('assets/indexnow.txt'));
copyFileSync(at('assets/robots.txt'), at('dist/robots.txt'));
copyFileSync(at('assets/_headers'), at('dist/_headers'));
copyFileSync(at('assets/_redirects'), at('dist/_redirects'));
console.log(`${live.length} 個站，${pages.size} 頁，程式 ${[[a.js, ...a.shared], a.my].map((l) => (l.reduce((n, p) => n + readFileSync(at('dist' + p)).length, 0) / 1024).toFixed(0)).join('＋')} KB，樣式 ${(readFileSync(at('dist' + a.css)).length / 1024).toFixed(0)} KB，字型 ${(font.length / 1024).toFixed(0)} KB`);
