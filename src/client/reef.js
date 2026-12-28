// 電腦的「換島」：從下面升上來的抽屜。點一座島就去；往下拉（平板）、點外面、按 Esc 都會關。
import { $, $$ } from './dom.js';
import { still } from './look.js';
import { sort } from './order.js';

const PULL = 70; // 往下拉超過這麼多就關

export default function reef() {
  const sheet = $('[data-reef]'), shore = $('.shore');
  let y0 = null, dy = 0;
  function shut() {
    if (!sheet.open || sheet.classList.contains('going-down')) return;
    if (still.matches) { sheet.close(); return; }
    sheet.classList.add('going-down');
    setTimeout(() => { sheet.classList.remove('going-down'); sheet.style.translate = ''; sheet.close(); }, 200);
  }
  $('[data-open-reef]').addEventListener('click', () => { sort(); sheet.showModal(); sheet.focus({ preventScroll: true }); });
  $('[data-shut-reef]').addEventListener('click', shut);
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a')) shut(); });
  sheet.addEventListener('touchstart', (e) => { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    if (dy && e.cancelable) e.preventDefault();
    sheet.style.translate = dy ? `0 ${dy}px` : '';
  }, { passive: false });
  sheet.addEventListener('touchend', () => { if (dy > PULL) shut(); else sheet.style.translate = ''; y0 = null; });
  addEventListener('pageshow', (e) => { if (e.persisted && sheet.open) sheet.close(); });
  // 上面那排島捲走了，「換島」才出現
  if (shore && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => document.body.classList.toggle('past', !e.isIntersecting)).observe(shore);
  // 圖先拿好，抽屜打開才不會一張一張跳出來
  const early = () => $$('img', sheet).forEach((x) => { new Image().src = x.src; });
  if (matchMedia('(min-width:1001px)').matches) addEventListener('load', () => setTimeout(early, 1200), { once: true });
}
