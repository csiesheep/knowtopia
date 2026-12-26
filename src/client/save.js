// 書籤按鈕。頁面上原本就有的、搜尋時才畫出來的，都用同一套。
import { SITES } from 'virtual:data';
import { $$ } from './dom.js';
import * as store from './store.js';
import { track } from './track.js';

const names = new Map(SITES.map((s) => [s.id, s.name]));
export function paint(root = document) {
  for (const b of $$('[data-save]', root)) {
    const id = b.dataset.save, on = store.has(id);
    b.setAttribute('aria-pressed', String(on));
    if ('words' in b.dataset) b.lastElementChild.textContent = on ? '已收藏' : '書籤';
    else b.setAttribute('aria-label', `${on ? '移除書籤' : '加書籤'}：${names.get(id)}`);
  }
  for (const n of $$('[data-saved-count]')) n.textContent = store.ids().length || '';
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-save]');
  if (!b) return;
  const on = store.toggle(b.dataset.save);
  b.classList.toggle('pop', on); // 收進來時跳一下
  if (on) track('save', b.dataset.save);
});
document.addEventListener('animationend', (e) => { if (e.animationName === 'pop') e.target.closest('.pop')?.classList.remove('pop'); });
store.onChange(() => paint());
