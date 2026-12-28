// 島排成一排、放不下的時候往左右滑：滑鼠可以拖，兩邊有箭頭；手指和觸控板用瀏覽器本來的滑法。滑的時候島會跟著晃。
import { $$ } from './dom.js';
import { still } from './look.js';

const HOLD = 5, THROW = 240; // 滑鼠移動超過 5 px 才算拖；放手後再滑多遠，跟放手時的速度有關

export default function slide(row) {
  const [back, next] = $$('[data-slide]', row.parentElement);
  let grab, was = row.scrollLeft, calm, drop = false;
  const far = () => row.scrollWidth - row.clientWidth, go = (left) => row.scrollTo({ left, behavior: still.matches ? 'auto' : 'smooth' });
  /** 大島會換行，不用滑。 */
  const slides = () => getComputedStyle(row).overflowX !== 'visible' && far() > 8;
  function show() {
    const on = slides(), l = on && row.scrollLeft > 4, r = on && row.scrollLeft < far() - 4;
    row.classList.toggle('more-l', l); row.classList.toggle('more-r', r);
    back.hidden = next.hidden = !on; back.disabled = !l; next.disabled = !r;
  }
  row.addEventListener('scroll', () => {
    const by = row.scrollLeft - was; was = row.scrollLeft; show();
    if (still.matches) return;
    row.style.setProperty('--sway', `${Math.max(-6, Math.min(6, by * 0.3)).toFixed(1)}deg`);
    clearTimeout(calm); calm = setTimeout(() => row.style.removeProperty('--sway'), 90);
  }, { passive: true });
  back.addEventListener('click', () => go(row.scrollLeft - row.clientWidth * 0.6));
  next.addEventListener('click', () => go(row.scrollLeft + row.clientWidth * 0.6));

  row.addEventListener('dragstart', (e) => e.preventDefault());
  row.addEventListener('pointerdown', (e) => {
    drop = false;
    if (e.pointerType === 'mouse' && !e.button && slides()) grab = { x: e.clientX, left: row.scrollLeft, last: e.clientX, at: e.timeStamp, v: 0 };
  });
  row.addEventListener('pointermove', (e) => {
    if (!grab) return;
    if (!e.buttons) { end(); return; }
    if (!grab.held && Math.abs(e.clientX - grab.x) > HOLD) { grab.held = drop = true; row.setPointerCapture(e.pointerId); row.classList.add('held'); }
    if (!grab.held) return;
    const ms = e.timeStamp - grab.at;
    if (ms > 0) grab.v = grab.v * 0.4 + (e.clientX - grab.last) / ms * 0.6;
    grab.last = e.clientX; grab.at = e.timeStamp;
    row.scrollLeft = grab.left - (e.clientX - grab.x);
  });
  function end(e) {
    const g = grab; grab = null;
    if (!g?.held) return;
    row.classList.remove('held');
    go(row.scrollLeft - (e && e.timeStamp - g.at < 80 ? g.v : 0) * THROW);
  }
  row.addEventListener('pointerup', end); row.addEventListener('pointercancel', () => end());
  row.addEventListener('click', (e) => { if (drop) { e.preventDefault(); e.stopPropagation(); } drop = false; }, true); // 拖完放手不算點島

  show();
  if ('ResizeObserver' in window) new ResizeObserver(show).observe(row);
  addEventListener('pageshow', show);
}
