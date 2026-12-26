// 看過的站。只存在這台裝置，不備份也不送出去；最多留 100 個，一個站只留最近一次。
import { SITES } from 'virtual:data';
import * as disk from './disk.js';

const known = new Set(SITES.filter((s) => !s.off).map((s) => s.id)), MAX = 100;
export const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function read() {
  try { const v = JSON.parse(disk.get('log')); return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && x.at > 0) : []; } catch { return []; }
}
export const list = () => read().filter((x) => known.has(x.id));
/** at 最近一次；d 最近一次打開的那天；n 打開過幾天。回傳 n。 */
export function note(id, opened, now = Date.now()) {
  const all = read(), old = all.find((x) => x.id === id), day = dayOf(now), x = { id, at: now, d: old?.d, n: old?.n || 0 };
  if (opened && x.d !== day) { x.d = day; x.n++; }
  disk.put('log', JSON.stringify([x, ...all.filter((y) => y.id !== id)].slice(0, MAX)));
  return x.n;
}
/** 清掉，回傳復原的函式。 */
export function clear() {
  const old = read();
  disk.put('log', '[]');
  return () => { const now = read(); disk.put('log', JSON.stringify([...now, ...old.filter((x) => !now.some((y) => y.id === x.id))].slice(0, MAX))); };
}
