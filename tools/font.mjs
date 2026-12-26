// 重新產生標題字型的子集（Huninn 粉圓體，SIL OFL 1.1）。標題用到新的字才需要跑，需要網路。
// 用法：NODE_USE_ENV_PROXY=1 node tools/font.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ISLES, SITES } from '../src/shared/data.js';
import { displayChars, render } from '../src/site/render.js';

const at = (p) => path.join(import.meta.dirname, '..', p);
const isles = Object.fromEntries([...ISLES.map((i) => i.slug), 'next'].map((n) => [n, readFileSync(at(`data/isles/${n}.svg`), 'utf8')]));
const shots = Object.fromEntries(SITES.map((s) => [s.id, { webp: '', jpg: '' }]));
const chars = displayChars([...render({ shots, isles, font: '', css: '', js: '', icon: '', touch: '', og: '' }).values(), readFileSync(at('src/admin-page/index.html'), 'utf8')]);
const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Huninn&text=${encodeURIComponent(chars)}`,
  { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' } })).text();
const urls = [...css.matchAll(/url\((.+?)\)/g)].map((m) => m[1]);
if (urls.length !== 1) throw new Error(`應該只有一個字型檔，拿到 ${urls.length} 個`);
const data = Buffer.from(await (await fetch(urls[0])).arrayBuffer());
writeFileSync(at('assets/huninn.woff2'), data);
writeFileSync(at('assets/huninn.txt'), chars + '\n');
console.log(`${[...chars].length} 個字，${data.length} bytes`);
