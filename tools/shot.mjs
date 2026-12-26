// 幫一個站截圖，產生 data/shots/<id>.jpg（1280×720）和 .webp（640×360）。用法：
//   node tools/shot.mjs <id> <網址>          用 Cloudflare 的遠端瀏覽器（免費方案每天 10 分鐘、10 秒一次）
//   node tools/shot.mjs <id> --file 圖.png   用已經有的圖
// 需要 CLOUDFLARE_API_TOKEN（Browser Rendering 的權限）和 CLOUDFLARE_ACCOUNT_ID。截完要打開看：不要收登入畫面、cookie 視窗、空白頁。
// 在有代理的環境前面加 NODE_USE_ENV_PROXY=1。
import { readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const [id, url, given] = process.argv.slice(2);
if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id || '') || !url) throw new Error('用法：node tools/shot.mjs <id> <網址>');
let image;
if (url === '--file') image = readFileSync(given);
else {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/browser-rendering/screenshot`, {
    method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ url, viewport: { width: 1280, height: 720 }, gotoOptions: { waitUntil: 'networkidle2', timeout: 45000 }, waitForTimeout: 2000 }),
  });
  if (!r.ok) throw new Error(`截圖失敗 ${r.status} ${(await r.text()).slice(0, 300)}`);
  image = Buffer.from(await r.arrayBuffer());
}
const out = path.join(import.meta.dirname, '../data/shots', id), fit = { fit: 'cover', position: 'top' };
await sharp(image).resize(1280, 720, fit).jpeg({ quality: 80, mozjpeg: true }).toFile(out + '.jpg');
await sharp(image).resize(640, 360, fit).webp({ quality: 78 }).toFile(out + '.webp');
console.log(`data/shots/${id}.jpg、.webp`);
