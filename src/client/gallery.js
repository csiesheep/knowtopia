// 介紹頁的四張圖：上面的大圖可以左右滑（瀏覽器本來的滑法，沒有 JS 也能滑），下面一排小圖按哪張就換到哪張。
import { $, $$ } from './dom.js';
import { still } from './look.js';

export default function gallery() {
  const box = $('[data-gallery]');
  if (!box) return;
  const stage = $('.stage', box), row = $('.thumbs', box), picks = $$('button', row), how = () => (still.matches ? 'auto' : 'smooth');
  let at = 0, aim = null, timer;
  function mark(i) {
    if (i === at) return;
    at = i;
    picks.forEach((x, n) => x.setAttribute('aria-pressed', n === i));
    row.scrollTo({ left: picks[i].offsetLeft - (row.clientWidth - picks[i].offsetWidth) / 2, behavior: how() }); // 小圖也跟著移到看得到的地方
  }
  row.addEventListener('click', (e) => {
    const i = picks.indexOf(e.target.closest('button'));
    if (i < 0) return;
    aim = i; clearTimeout(timer); timer = setTimeout(() => { aim = null; }, 900); // 滑過中間那幾張的時候，不要一張一張亮
    mark(i); stage.scrollTo({ left: i * stage.clientWidth, behavior: how() });
  });
  stage.addEventListener('scroll', () => {
    const i = Math.max(0, Math.min(picks.length - 1, Math.round(stage.scrollLeft / stage.clientWidth)));
    if (aim === null) mark(i); else if (i === aim && Math.abs(stage.scrollLeft - i * stage.clientWidth) < 2) aim = null;
  }, { passive: true });
  for (const t of ['pointerdown', 'wheel']) stage.addEventListener(t, () => { aim = null; }, { passive: true });
  // 頁面都好了，再把後面三張先拿來，按下去就看得到。省流量的人等滑到才拿
  const rest = () => { if (!navigator.connection?.saveData) for (const x of $$('img[loading]', stage)) x.loading = 'eager'; };
  if (document.readyState === 'complete') rest(); else addEventListener('load', rest);
}
