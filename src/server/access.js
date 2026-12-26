// 驗證 Cloudflare Access 的登入證明（RS256 JWT）。Access 已經擋在網域前面，這裡再驗一次，設定被改錯時資料不會跟著公開。
// 做法跟遊戲間統計的 monitor/worker.js 一樣。
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
const KEEP = 3600000, RETRY = 60000;

function bytes(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) return null;
  try { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)); } catch { return null; }
}
function object(s) {
  const b = bytes(s);
  try { const v = b && JSON.parse(new TextDecoder().decode(b)); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

/** certs()：回 { keys: [JWK] }。公鑰留一小時；找不到 kid 時重抓，一分鐘最多一次。 */
export function keyring(certs, now = Date.now) {
  let keys = null, at = 0, missed = -Infinity;
  const load = async () => { keys = new Map(((await certs()).keys || []).filter((k) => k.kty === 'RSA').map((k) => [k.kid, k])); at = now(); };
  return async (kid) => {
    if (!keys || now() - at > KEEP) await load();
    else if (!keys.has(kid) && now() - missed > RETRY) { missed = now(); await load(); }
    const k = keys.get(kid);
    return k ? crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg: 'RS256', ext: true }, RSA, false, ['verify']) : null;
  };
}

/** 每一項都對才是 true；解不開、丟錯都是 false。 */
export async function verifyAccess(token, key, { aud, team, email, now = Date.now() }) {
  try {
    if (!aud || !team || !email || typeof token !== 'string' || token.length > 16384) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const head = object(parts[0]), claims = object(parts[1]), sig = bytes(parts[2]);
    if (head?.alg !== 'RS256' || !head.kid || head.crit !== undefined || !claims || !sig) return false;
    const k = await key(head.kid);
    if (!k || !(await crypto.subtle.verify(RSA, k, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`)))) return false;
    return [].concat(claims.aud).includes(aud) && claims.iss === team && typeof claims.exp === 'number' && claims.exp * 1000 > now
      && (claims.nbf === undefined || claims.nbf * 1000 <= now) && String(claims.email).toLowerCase() === email.toLowerCase();
  } catch { return false; }
}
