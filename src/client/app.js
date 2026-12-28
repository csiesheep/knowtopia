import { $, $$ } from './dom.js';
import { tell } from './ga.js';
import home from './home.js';
import { note } from './log.js';
import { sort } from './order.js';
import play, { went } from './play.js';
import { paint } from './save.js';
import site from './site.js';
import tag from './tag.js';
import { track } from './track.js';
import slide from './slide.js';

paint();
// 打開作者的網站：卡片、介紹、書籤、下一站都算，同一頁同一個站只記一次。滑鼠中鍵也算，右鍵不算
const counted = new Set();
for (const type of ['click', 'auxclick']) {
  document.addEventListener(type, (e) => {
    const id = e.target.closest('[data-out]')?.dataset.out;
    if (!id || (type === 'auxclick' && e.button !== 1)) return;
    went(id);
    if (!counted.has(id)) { counted.add(id); track('out', id); tell('open_site', { site: id }); }
  });
}
// 換頁時，點的那張封面會移到介紹頁的位置（樣式 .going；不支援的瀏覽器就直接換頁）
document.addEventListener('click', (e) => {
  const to = e.target.closest('a[href^="/site/"]')?.closest('.card,.row-site')?.querySelector('img');
  if (!to) return;
  for (const x of $$('.going')) x.classList.remove('going');
  to.classList.add('going');
});
document.addEventListener('click', (e) => { const a = e.target.closest('[data-isle]:not([aria-current])'); if (a) track('isle', a.dataset.isle); });
// 海面捲出畫面就不用再動
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => e.target.classList.toggle('away', !e.isIntersecting)).observe($('.sea'));
// 排完島按上一頁回來，瀏覽器會拿出原來那份頁面
addEventListener('pageshow', (e) => { if (e.persisted) sort(); });
// 島多到要左右滑的時候，讓亮著的那座出現在畫面上
const isles = $('.isles.many'), lit = isles && $('[aria-current]', isles);
if (lit) isles.scrollLeft = lit.offsetLeft - (isles.clientWidth - lit.offsetWidth) / 2;
if (isles) slide(isles);
if (document.body.dataset.page === 'site') note($('main').dataset.id);
play();
// 「我的」比較大，到那一頁才載入
({ home, tag, site, my: () => import('./my.js').then((m) => m.default()) })[document.body.dataset.page]?.();
