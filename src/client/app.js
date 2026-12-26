import bookmarks from './bookmarks.js';
import { $ } from './dom.js';
import './ga.js';
import home from './home.js';
import recommend from './recommend.js';
import { paint } from './save.js';
import site from './site.js';
import tag from './tag.js';
import { track } from './track.js';

paint();
// 打開作者的網站：卡片、介紹、書籤、下一站都算，同一頁同一個站只記一次。滑鼠中鍵也算，右鍵不算
const went = new Set();
for (const type of ['click', 'auxclick']) {
  document.addEventListener(type, (e) => {
    const id = e.target.closest('[data-out]')?.dataset.out;
    if (!id || went.has(id) || (type === 'auxclick' && e.button !== 1)) return;
    went.add(id); track('out', id);
  });
}
document.addEventListener('click', (e) => { const a = e.target.closest('[data-isle]:not([aria-current])'); if (a) track('isle', a.dataset.isle); });
// 島多到要左右滑的時候，讓亮著的那座出現在畫面上
const isles = $('.isles.many'), lit = isles && $('[aria-current]', isles);
if (lit) isles.scrollLeft = lit.offsetLeft - (isles.clientWidth - lit.offsetWidth) / 2;
({ home, tag, site, bookmarks, recommend })[document.body.dataset.page]?.();
