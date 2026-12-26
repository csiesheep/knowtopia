// 兩個 Worker 共用的小工具：JSON 回應、讀 body、雜湊、日期。
const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
export const json = (status, body, extra) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
export const fail = (status, error, more) => json(status, { error, ...more });

/** 讀 JSON 物件，超過上限就停。回 { body } 或 { res }。 */
export async function readJson(request, max = 4096) {
  const chunks = [];
  let n = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > max) { reader.cancel().catch(() => {}); return { res: fail(413, 'too_large') }; }
      chunks.push(value);
    }
  }
  const all = new Uint8Array(n);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  try {
    const body = JSON.parse(new TextDecoder().decode(all));
    if (body && typeof body === 'object' && !Array.isArray(body)) return { body };
  } catch { /* 下面一起回 */ }
  return { res: fail(400, 'bad_request') };
}

/** 會改東西的請求只收同一個網域的頁面送來的。 */
export const sameOrigin = (request) => request.headers.get('origin') === new URL(request.url).origin;

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
export const randomHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async (s) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));

export const DAY = 86400000;
/** 台灣日期 YYYY-MM-DD */
export const twDay = (ms) => new Date(ms + 8 * 3600000).toISOString().slice(0, 10);

/** 去掉控制字元和看不見的方向字元，頭尾空白也去掉；空的 → null。 */
export const clean = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim() || null : null);
export const chars = (s) => [...s].length;
