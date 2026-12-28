// 畫面出來之前執行：放在 <head> 先照設定換樣子，放在島的後面先照順序排好，才不會先閃一下原本的。要保持很小。
import { apply } from './look.js';
import { sort } from './order.js';
import { start } from './tide.js';

apply(); sort(); start();
// 換頁的動畫還沒放完，整頁都按不動；手一碰就直接跳到最後
if (!document.body) addEventListener('pagereveal', ({ viewTransition: v }) => {
  if (!v) return;
  v.ready.catch(() => {}); addEventListener('pointerdown', () => v.skipTransition(), { once: true, capture: true });
});
