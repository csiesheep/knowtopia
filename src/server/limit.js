// 同一個 IP 的減速帶。只在記憶體裡，IP 先加隨機值雜湊，不寫進資料庫也不寫進記錄。
const WINDOW = 600000;
const hits = new Map();
let salt = '';
export async function tooMany(ip, bucket, max, t = Date.now()) {
  if (!ip) return false;
  if (!salt) salt = crypto.randomUUID();
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ip)));
  const key = bucket + ':' + d.slice(0, 12).join('.');
  if (hits.size > 5000) for (const [k, v] of hits) if (t - v.start > WINDOW) hits.delete(k);
  const h = hits.get(key);
  if (!h || t - h.start > WINDOW) { hits.set(key, { start: t, n: 1 }); return false; }
  return ++h.n > max;
}
