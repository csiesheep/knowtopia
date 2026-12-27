// 同一個 IP 的上限。IP 不寫進資料庫也不寫進記錄，只留雜湊。
import { sha256, twDay } from './http.js';

/** IPv6 一戶就有一整段位址，只看前 64 位元。 */
export function who(ip) {
  if (!ip.includes(':')) return ip;
  const [a, b] = ip.split('::').map((s) => s.split(':').filter(Boolean));
  return (b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a).slice(0, 4).join(':');
}

const WINDOW = 600000;
const hits = new Map();
let salt = '';
/** 減速帶：十分鐘內幾次。只在記憶體裡。 */
export async function tooMany(ip, bucket, max, t = Date.now()) {
  if (!ip) return false;
  if (!salt) salt = crypto.randomUUID();
  const key = bucket + ':' + (await sha256(salt + who(ip))).slice(0, 24);
  if (hits.size > 5000) for (const [k, v] of hits) if (t - v.start > WINDOW) hits.delete(k);
  const h = hits.get(key);
  if (!h || t - h.start > WINDOW) { hits.set(key, { start: t, n: 1 }); return false; }
  return ++h.n > max;
}

/** 一天的量。記在 Cloudflare 的快取，每個機房各算各的，隔天就沒用了。沒有它的話，不帶 cookie 就能一直換裝置代號，一個人灌滿全站的額度。 */
export async function overDay(cache, ip, bucket, n, max, t = Date.now()) {
  if (!cache || !ip) return false;
  try {
    const key = `https://knowtopia.csiesheep.com/api/_limit/${bucket}/${twDay(t)}/${await sha256(who(ip))}`;
    const old = await cache.match(key), used = old ? Number(await old.text()) || 0 : 0;
    if (used + n > max) return true;
    await cache.put(key, new Response(String(used + n), { headers: { 'cache-control': 'max-age=86400' } }));
  } catch (e) { console.error(e?.message || e); }
  return false;
}
