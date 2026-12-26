// 「全部的島」：排列。用手指或滑鼠拖，或按每座島下面的箭頭；每動一次就存起來。
import { ISLES } from 'virtual:data';
import { $, $$ } from './dom.js';
import { arrange, keyOf, save, saved, sort } from './order.js';

const EDGE = 70; // 拖到畫面上下這麼近的地方就跟著捲
const still = matchMedia('(prefers-reduced-motion:reduce)');

export default function isles() {
  const box = $('[data-ordered]'), start = $('[data-arrange]'), reset = $('[data-reset]'), how = $('[data-how]'), said = $('[data-moved]');
  const spots = () => [...box.children], usual = arrange(spots().map(keyOf), ISLES.map((i) => i.slug));
  const on = () => start.getAttribute('aria-pressed') === 'true';
  let drag;

  /** 換位置，每座島從原來的地方滑過去。from：島現在在畫面上的位置。 */
  function slide(from) {
    if (still.matches) return;
    for (const x of spots()) {
      const a = from.get(x), b = x.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) x.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
  }
  const where = () => new Map(spots().map((x) => [x, x.getBoundingClientRect()]));
  function show() {
    const all = spots();
    reset.hidden = !on() || all.every((x, i) => keyOf(x) === usual[i]);
    all.forEach((x, i) => { const [back, next] = $$('[data-move]', x); back.disabled = !i; next.disabled = i === all.length - 1; });
  }
  function put(spot, to, from = where()) {
    const rest = spots().filter((x) => x !== spot);
    box.insertBefore(spot, rest[to] || null);
    save(spots().map(keyOf)); slide(from); show();
    said.textContent = `${spot.dataset.name}排到第 ${to + 1} 個。`;
  }

  start.addEventListener('click', () => {
    const now = !on();
    start.setAttribute('aria-pressed', String(now)); start.textContent = now ? '完成' : '排列';
    box.classList.toggle('arranging', now); how.hidden = !now; said.textContent = '';
    for (const a of $$('.isle', box)) if (now) a.tabIndex = -1; else a.removeAttribute('tabindex');
    show();
  });
  reset.addEventListener('click', () => { const from = where(); save([]); sort(usual); slide(from); show(); said.textContent = '排回原本的順序了。'; start.focus(); });
  box.addEventListener('click', (e) => {
    if (!on()) return;
    const button = e.target.closest('[data-move]');
    if (!button) { e.preventDefault(); e.stopPropagation(); return; } // 排列的時候，點島不會離開這一頁，也不算點過
    const spot = button.closest('li');
    put(spot, spots().indexOf(spot) + Number(button.dataset.move));
    (button.disabled ? $('[data-move]:not(:disabled)', spot) : button)?.focus({ preventScroll: true }); // 搬動之後位置會跑掉
  });
  box.addEventListener('dragstart', (e) => e.preventDefault());

  // 拖的時候先不動頁面結構，只移動看起來的位置，放手才真的換。手機上碰著的東西被搬走，拖動會中斷
  const home = (i, j) => { const a = drag.at[i], b = drag.at[j]; return `${b.left - a.left}px ${b.top - a.top}px`; };
  function follow() {
    const dx = drag.x - drag.x0, dy = drag.y + scrollY - drag.y0, me = drag.at[drag.from];
    drag.spot.style.translate = `${dx}px ${dy}px`;
    const near = drag.at.map((r, i) => [Math.hypot(r.left - me.left - dx, r.top - me.top - dy), i]).sort((a, b) => a[0] - b[0])[0][1];
    if (near === drag.to) return;
    drag.to = near;
    drag.all.forEach((x, i) => {
      if (x === drag.spot) return;
      const j = i > drag.from && i <= near ? i - 1 : i < drag.from && i >= near ? i + 1 : i;
      x.style.translate = j === i ? '' : home(i, j);
    });
  }
  function scroll() {
    if (!drag) return;
    const by = drag.y < EDGE ? -9 : drag.y > innerHeight - EDGE ? 9 : 0;
    if (by && drag.moved) { scrollBy({ top: by, behavior: 'instant' }); follow(); }
    requestAnimationFrame(scroll);
  }
  function drop(keep) {
    if (!drag) return;
    const { spot, all, from, to, moved } = drag, seen = where();
    drag = null; spot.classList.remove('held'); box.classList.remove('dragging');
    for (const x of all) x.style.translate = '';
    if (keep && moved && to !== from) put(spot, to, seen); else slide(seen);
  }
  box.addEventListener('pointerdown', (e) => {
    const spot = on() && !drag && e.isPrimary && e.button === 0 && !e.target.closest('button') && e.target.closest('li');
    if (!spot) return;
    const all = spots(), at = all.map((x) => { const r = x.getBoundingClientRect(); return { left: r.left, top: r.top + scrollY }; }), from = all.indexOf(spot);
    drag = { spot, all, at, from, to: from, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY + scrollY, moved: false };
    spot.classList.add('held'); box.classList.add('dragging');
    requestAnimationFrame(scroll);
  });
  document.addEventListener('pointermove', (e) => { if (drag?.id === e.pointerId) { Object.assign(drag, { x: e.clientX, y: e.clientY, moved: true }); follow(); } });
  document.addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId) drop(true); });
  document.addEventListener('pointercancel', (e) => { if (drag?.id === e.pointerId) drop(false); });
  if (saved().length) show();
}
