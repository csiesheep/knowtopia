// 畫面出來之前執行：放在 <head> 先照設定換樣子，放在島的後面先照順序排好，才不會先閃一下原本的。要保持很小。
import { apply } from './look.js';
import { sort } from './order.js';
import { start } from './tide.js';

apply(); sort(); start();
// 有換頁名字的島和小船，換頁時會單獨拿出來畫。那一排比螢幕窄的時候（電腦），已經滑到外面的就不給名字，不然會從旁邊冒出來
if (!document.body) for (const t of ['pageswap', 'pagereveal']) addEventListener(t, () => {
  const row = document.querySelector('.shore .many'), r = row?.getBoundingClientRect();
  if (r && r.width < innerWidth - 2) for (const x of row.querySelectorAll('[aria-current],.boat')) { const b = x.getBoundingClientRect(); x.style.viewTransitionName = b.left < r.left || b.right > r.right ? 'none' : ''; }
});
// 換頁的動畫還沒放完，整頁都按不動；手一碰就直接跳到最後
if (!document.body) addEventListener('pagereveal', ({ viewTransition: v }) => {
  if (!v) return;
  v.ready.catch(() => {}); addEventListener('pointerdown', () => v.skipTransition(), { once: true, capture: true });
});
