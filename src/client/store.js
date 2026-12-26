// 書籤。存在這台裝置；另外請伺服器寫一份 cookie 當備份（規格「書籤」一節說明原因）。
import { SITES } from 'virtual:data';
import * as disk from './disk.js';
import { post } from './dom.js';

const known = new Set(SITES.map((s) => s.id));
const listeners = [];
function read() {
  try { const v = JSON.parse(disk.get('saved')); return Array.isArray(v) ? v.filter((id) => known.has(id)) : null; } catch { return null; }
}
let list = read();
const tell = () => listeners.forEach((f) => f());

let timer;
function backup() {
  clearTimeout(timer);
  timer = setTimeout(() => post('/api/saved', { ids: list }, 'PUT').catch(() => {}), 300);
}

export const ids = () => list || [];
export const has = (id) => ids().includes(id);
export function set(next) { list = next; disk.put('saved', JSON.stringify(list)); backup(); tell(); }
/** 回傳現在有沒有在書籤裡。 */
export function toggle(id) { const on = !has(id); set(on ? [...ids(), id] : ids().filter((x) => x !== id)); return on; }
export const onChange = (f) => listeners.push(f);

// 本機沒有資料：第一次來，或被瀏覽器清掉了。問一次備份；刪光的時候本機是 []，不會走到這裡。
export const ready = list ? Promise.resolve() : fetch('/api/saved').then((r) => r.json()).then(({ ids: old }) => {
  const back = old.filter((id) => known.has(id));
  if (back.length) set([...back, ...ids().filter((id) => !back.includes(id))]);
  else if (disk.get('saved') === null) disk.put('saved', '[]'); // 這段時間可能已經存了東西，不要蓋掉
}).catch(() => {});

addEventListener('storage', (e) => { if (e.key === 'knowtopia.saved') { list = read() || []; tell(); } }); // 另一個分頁改了
