// 圖沒載到就再拿一次：剛換版的那幾秒，或網路斷了一下。網址加上時間，因為手機可能已經記住「沒有這張圖」。
import { $$ } from './dom.js';

const WAITS = [0, 4000], tries = new WeakMap();
export const fresh = (src) => `${src.split('?')[0]}?${Date.now().toString(36)}`;

function again(img) {
  const n = tries.get(img) || 0, src = img.currentSrc || img.src;
  if (n >= WAITS.length || !src.startsWith(location.origin + '/')) return;
  tries.set(img, n + 1);
  setTimeout(() => {
    const url = fresh(src), used = $$('source', img.closest('picture') || img).find((s) => new URL(s.srcset, location.href).href === src);
    if (used) used.srcset = url; else img.src = url;
  }, WAITS[n]);
}
export default function watch() {
  document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') again(e.target); }, true);
  for (const img of document.images) if (img.complete && !img.naturalWidth) again(img); // 這支程式來之前就沒載到的
}
