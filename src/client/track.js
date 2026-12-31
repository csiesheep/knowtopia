// 自己的統計：進站（從哪一頁、哪篇貼文）、看介紹、打開站、加書籤、點島、搜不到、玩「我的島」。送失敗就算了。
import * as disk from './disk.js';
import { post } from './dom.js';

/** ?internal=1 之後這個分頁都不計入；?internal=0 取消。 */
export const internal = (() => {
  const asked = new URLSearchParams(location.search).get('internal');
  try {
    if (asked === '1') sessionStorage.setItem('knowtopia.internal', '1');
    if (asked === '0') sessionStorage.removeItem('knowtopia.internal');
    return sessionStorage.getItem('knowtopia.internal') === '1';
  } catch { return asked === '1'; }
})();

const ua = navigator.userAgent;
export const inApp = /Barcelona/.test(ua) ? 'Threads' : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV/.test(ua) ? 'Facebook' : /\bLine\//.test(ua) ? 'LINE' : null;
const dev = /Mobi|Android|iPhone|iPad/.test(ua) || navigator.maxTouchPoints > 1 ? 'mobile' : 'desktop';
function ref() {
  if (inApp === 'Threads') return 'threads';
  if (inApp === 'LINE') return 'line';
  if (!document.referrer) return inApp ? 'other' : 'direct';
  const host = new URL(document.referrer).hostname;
  if (/(^|\.)threads\.(net|com)$/.test(host)) return 'threads';
  if (/(^|\.)google\.[a-z.]+$/.test(host)) return 'google';
  if (/(^|\.)bing\.com$/.test(host)) return 'bing';
  if (/(^|\.)search\.yahoo\.com$/.test(host)) return 'yahoo';
  if (/(^|\.)line\.me$/.test(host)) return 'line';
  return 'other';
}

// 第一次來的裝置要等第一個回應給了識別碼，再送下一批，不然會算成兩個人
let met = !!disk.get('day');
let queue = [], timer, busy = false;
async function flush(leaving) {
  if (!queue.length || (busy && !leaving)) return;
  const events = queue.splice(0, 20);
  busy = true;
  try { await post('/api/events', { dev, ref: ref(), events }); met = true; } catch { /* 不打擾訪客 */ }
  busy = false;
  if (queue.length) flush();
}
export function track(t, k) {
  if (internal) return;
  queue.push(k ? { t, k } : { t });
  clearTimeout(timer);
  // 打開網站、點島之後常常馬上離開這一頁，等一下再送偶爾會掉
  if (t === 'out' || t === 'isle') flush(met); else timer = setTimeout(flush, 300);
}
addEventListener('pagehide', () => flush(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(met); });

const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
/** 從哪一頁進來：home、my、tag:哪座島或標籤、site:哪個站、other。 */
const page = () => { const [, kind, name] = location.pathname.split('/'); return !kind ? 'home' : kind === 'my' ? 'my' : (kind === 'tag' || kind === 'site') && name ? `${kind}:${name}` : 'other'; };
if (disk.get('day') !== today) { disk.put('day', today); track('visit', page()); }
// 貼出去的網址後面加 ?src=名字，就知道是哪一篇帶人來的。記完就從網址拿掉，不然那個人再分享出去，會算到同一篇
const asked = new URLSearchParams(location.search).get('src');
if (asked !== null) {
  const src = asked.toLowerCase(), key = `${today} ${src}`;
  if (/^[a-z0-9_-]{1,32}$/.test(src) && !internal && disk.get('src') !== key) { disk.put('src', key); track('src', src); }
  const url = new URL(location.href); url.searchParams.delete('src'); history.replaceState(history.state, '', url);
}
/** 我的島現在的樣子（shared/play.js 的 sketch）。跟今天記過的一樣就不用再記。 */
export function home(text) {
  if (internal || !text || disk.get('did-home') === `${today} ${text}`) return;
  disk.put('did-home', `${today} ${text}`); track('home', text);
}
/** 玩「我的島」：open 打開「我的」、egg 挑了蛋、hatch 孵出來、pet 照顧小動物、grow 養大了、decor 佈置、photo 拍明信片。一天各記一次，不記名字。 */
export function mine(k) {
  if (internal || disk.get('did-' + k) === today) return;
  disk.put('did-' + k, today); track('mine', k);
}
