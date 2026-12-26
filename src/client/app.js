import bookmarks from './bookmarks.js';
import { $$ } from './dom.js';
import './ga.js';
import home from './home.js';
import recommend from './recommend.js';
import site from './site.js';
import * as store from './store.js';
import tag from './tag.js';
import { track } from './track.js';

const buttons = $$('[data-save]').map((b) => [b, b.getAttribute('aria-label')?.split('：')[1]]);
function paint() {
  for (const [b, name] of buttons) {
    const on = store.has(b.dataset.save);
    b.setAttribute('aria-pressed', String(on));
    if ('words' in b.dataset) b.textContent = on ? '已加書籤' : '加書籤';
    else b.setAttribute('aria-label', `${on ? '移除書籤' : '加書籤'}：${name}`);
  }
  for (const n of $$('[data-saved-count]')) n.textContent = store.ids().length || '';
}
for (const [b] of buttons) b.addEventListener('click', () => { if (store.toggle(b.dataset.save)) track('save', b.dataset.save); });
store.onChange(paint); paint();
({ home, tag, site, bookmarks, recommend })[document.body.dataset.page]?.();
