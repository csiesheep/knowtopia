// 重新產生分享連結的預覽圖 assets/og.jpg（1200×630）。改了首頁標題或島才需要跑。先 npm run build。
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ISLES } from '../src/shared/data.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const at = (p) => path.join(import.meta.dirname, '..', p);
const font = readFileSync(at('assets/huninn.woff2')).toString('base64');
const art = ISLES.slice(0, 5).map((i) => `<img src="data:image/svg+xml;base64,${readFileSync(at(`data/isles/${i.slug}.svg`)).toString('base64')}">`), isles = art.slice(0, 3).join('') + '<br>' + art.slice(3).join('');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>@font-face{font-family:Huninn;src:url(data:font/woff2;base64,${font})}
body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:0 40px 0 56px;background:linear-gradient(#095a8d,#0f74aa);color:#fff;font-family:Huninn;display:flex;align-items:center;gap:40px}
h1{font-size:84px;line-height:1.1;margin:0;font-weight:400;white-space:nowrap}p{font-size:40px;margin:22px 0 0;line-height:1.3}
div+div{flex:1;text-align:center;font-size:0}img{width:214px;margin:12px 0}img:nth-child(2){position:relative;top:22px}</style>
<div><h1>知識烏托邦</h1><p>大家做的知識網站，<br>都住在這片海上</p></div><div>${isles}</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: at('assets/og.jpg'), type: 'jpeg', quality: 86 });
await browser.close();
console.log('assets/og.jpg');
