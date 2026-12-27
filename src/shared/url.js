// 網址比對：同一個站的不同寫法要變成同一個字串。瀏覽器和 Worker 共用。
const TRACKING = /^(utm_|fbclid$|gclid$|igsh|si$|internal$)/i;

/** 'host/path?query'；不是 http(s) 或太長 → null。 */
export function normUrl(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.length > 500) return null;
  let u;
  try { u = new URL(s); } catch { return null; }
  if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.hostname) return null;
  const query = u.search.slice(1).split('&').filter((p) => p && !TRACKING.test(p.split('=')[0])).join('&');
  return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + (query ? '?' + query : '');
}

/** 陌生人貼的網址只收公開的網站：不收帳密、IP、內網名稱。 */
export function publicHost(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch { return false; }
  if (u.username || u.password) return false;
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!h.includes('.') || h.startsWith('[') || /^[\d.]+$/.test(h)) return false;
  return !/(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|onion)$/.test(h);
}
