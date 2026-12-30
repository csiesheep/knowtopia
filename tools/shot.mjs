// 幫一個站準備圖：data/shots/<id>.jpg（1280×720，分享連結用）、<id>-wide.webp、<id>-tall.webp（卡片的封面）。用法：
//   node tools/shot.mjs <id> <網址>          截圖。用 Cloudflare 的遠端瀏覽器（免費方案每天 10 分鐘、10 秒一次）
//   node tools/shot.mjs <id> --file 圖.png   用已經有的圖，要是 16:9
//   node tools/shot.mjs <id> --cover 圖.png  只拿這張圖當封面，不動分享用的 .jpg。crop 就要照這張圖來量
//   node tools/shot.mjs <id>                 不重新截圖，照 data/sites.js 的 crop 再切一次封面
//   node tools/shot.mjs <id> --pics 1.png 2.png 3.png   介紹頁另外三張圖（要 16:10，至少 960×600），小圖也一起做。每張在看什麼寫進 data/sites.js 的 pics
// 截圖需要 CLOUDFLARE_API_TOKEN（Browser Rendering 的權限）和 CLOUDFLARE_ACCOUNT_ID。截完要打開看：不要收登入畫面、cookie 視窗、空白頁。
// 清楚的原圖（3840×2160）留在 .shots/，不進 git。在有代理的環境前面加 NODE_USE_ENV_PROXY=1。
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { COVERS, byId, cropBox } from '../src/shared/data.js';

/** 介紹頁的四張圖：<id>-1、-2、-3 是大圖，-0s 到 -3s 是下面那排小圖（-0s 是封面）。 */
export async function pictures(id, files) {
  const out = path.join(import.meta.dirname, '..', 'data/shots', id);
  const save = (f, name, w, h, quality) => sharp(f).resize({ width: w, height: h, fit: 'cover', position: 'top' }).webp({ quality }).toFile(`${out}-${name}.webp`);
  for (const f of files) { const { width: w, height: h } = await sharp(f).metadata(); if (w < 960 || h < 600) throw new Error(`${f} 只有 ${w}×${h}，要至少 960×600，不然放大會糊`); }
  await save(`${out}-wide.webp`, '0s', 240, 150, 74);
  for (const [i, f] of files.entries()) { await save(f, i + 1, 960, 600, 78); await save(f, `${i + 1}s`, 240, 150, 74); }
}

/** 從整個畫面切出封面。crop 用 1280×720 的座標，圖可以更大。 */
export async function cover(image, crop, size) {
  const k = (await sharp(image).metadata()).width / 1280, box = cropBox(crop, size);
  const area = Object.fromEntries(Object.entries(box).map(([n, v]) => [n, Math.round(v * k)]));
  return sharp(image).extract(area).resize(size.w, size.h).webp({ quality: 80 }).toBuffer();
}

async function shoot(url) {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/browser-rendering/screenshot`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ url, viewport: { width: 1280, height: 720, deviceScaleFactor: 3 }, gotoOptions: { waitUntil: 'networkidle2', timeout: 45000 }, waitForTimeout: 2000 }),
  });
  if (!r.ok) throw new Error(`截圖失敗 ${r.status} ${(await r.text()).slice(0, 300)}`);
  return Buffer.from(await r.arrayBuffer());
}

if (import.meta.filename === process.argv[1]) {
  const [id, url, given] = process.argv.slice(2);
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id || '')) throw new Error('用法：node tools/shot.mjs <id> [網址]');
  const at = (p) => path.join(import.meta.dirname, '..', p), kept = at(`.shots/${id}.png`), out = at(`data/shots/${id}`);
  if (url === '--pics') {
    const files = process.argv.slice(4);
    if (files.length !== 3) throw new Error('要剛好三張圖');
    await pictures(id, files); console.log(`data/shots/${id}-1.webp 到 -3.webp，和四張小圖`); process.exit();
  }
  if (url) {
    mkdirSync(at('.shots'), { recursive: true });
    const full = sharp(url.startsWith('--') ? readFileSync(given) : await shoot(url)).resize({ width: 3840, height: 2160, fit: 'cover', position: 'top' });
    await full.png().toFile(kept);
    if (url !== '--cover') { await sharp(kept).resize(1280, 720).jpeg({ quality: 80, mozjpeg: true }).toFile(out + '.jpg'); console.log(`data/shots/${id}.jpg`); }
  }
  const crop = byId.get(id)?.crop;
  if (!crop) console.log(`data/sites.js 還沒有 ${id} 的 crop。看過圖、寫好之後再執行 node tools/shot.mjs ${id}`);
  else if (!existsSync(kept)) throw new Error('沒有原圖，請加上網址重新截圖');
  else for (const [k, size] of Object.entries(COVERS)) { await sharp(await cover(kept, crop[k], size)).toFile(`${out}-${k}.webp`); if (k === 'wide') await pictures(id, []); console.log(`data/shots/${id}-${k}.webp`); }
}
