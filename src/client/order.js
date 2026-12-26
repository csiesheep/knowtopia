// 每個人自己排的島的順序。只存在這台裝置。
import * as disk from './disk.js';

/** now：頁面上有的島；saved：這個人排過的。排過的照順序在前面，後來才有的新島接在後面，已經不在的拿掉。 */
export const arrange = (now, saved) => [...new Set(saved)].filter((x) => now.includes(x)).concat(now.filter((x) => !saved.includes(x)));
export function saved() {
  try { const v = JSON.parse(disk.get('isles')); return Array.isArray(v) ? v : []; } catch { return []; }
}
export const save = (keys) => disk.put('isles', keys.length ? JSON.stringify(keys) : '');
export const keyOf = (el) => el.dataset.isle || el.dataset.key;
/** 照順序重排頁面上的島。 */
export function sort(order = saved()) {
  for (const box of document.querySelectorAll('[data-ordered]')) {
    const all = [...box.children], keys = all.map(keyOf), want = arrange(keys, order);
    if (want.some((k, i) => k !== keys[i])) box.append(...want.map((k) => all[keys.indexOf(k)]));
  }
}
