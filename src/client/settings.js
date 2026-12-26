// 「我的」裡面的設定：大島小島、動畫、小動物。匯出匯入在 bookmarks.js，島的順序在 isles.js。
import { $, $$ } from './dom.js';
import { on, set, still } from './look.js';

export default function settings() {
  for (const r of $$('[name=size]')) { r.checked = (r.value === 'big') === on('big'); r.addEventListener('change', () => set('big', r.value === 'big')); }
  // 開關寫的是「有沒有」，存的是「不要」
  for (const x of $$('[data-without]')) { x.checked = !on(x.dataset.without); x.addEventListener('change', () => set(x.dataset.without, !x.checked)); }
  if (still.device) { const x = $('[data-without=calm]'); x.checked = false; x.disabled = true; $('[data-device-still]').hidden = false; }
}
