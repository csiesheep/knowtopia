// 書籤。存在這台裝置；另外請伺服器寫一份 cookie 當備份（規格「書籤」一節說明原因）。
// localStorage 的 key：saved 書籤；restored 問過備份了；dirty 有還沒備份到的修改。被瀏覽器清掉時三個一起不見，就會重新問備份。
import { SITES } from 'virtual:data';
import * as disk from './disk.js';
import { post } from './dom.js';

const known = new Set(SITES.map((s) => s.id));
const listeners = [];
// 不認得的 id 也留著：可能是這一頁打開之後才上架的站，在別的分頁加的
function read() {
  try { const v = JSON.parse(disk.get('saved')); return Array.isArray(v) ? v.filter((id) => typeof id === 'string') : []; } catch { return []; }
}
let list = read();
const refresh = () => { list = read(); listeners.forEach((f) => f()); };
// 回到這一頁時，清單有變才重畫。沒變也重畫的話，鍵盤和報讀的位置會不見
const recheck = () => { if (JSON.stringify(read()) !== JSON.stringify(list)) refresh(); };

let timer, sending = '';
function backup() {
  clearTimeout(timer);
  const text = JSON.stringify(read());
  // 還沒問過備份就先不寫，免得用剛加的一兩個蓋掉原本的
  if (!disk.get('restored') || !disk.get('dirty') || sending === text) return;
  sending = text;
  post('/api/saved', { ids: JSON.parse(text) }, 'PUT').then((r) => { if (r.ok && JSON.stringify(read()) === text) disk.put('dirty', ''); }).catch(() => {}).finally(() => { if (sending === text) sending = ''; });
}
/** 每次都從最新的改起：同時開著的分頁、按上一頁回來的頁面，手上的清單可能是舊的。 */
function change(edit) {
  const next = edit(read());
  disk.put('saved', JSON.stringify(next)); disk.put('dirty', '1');
  refresh();
  clearTimeout(timer); timer = setTimeout(backup, 300);
}

export const ids = () => list.filter((id) => known.has(id));
export const has = (id) => list.includes(id);
export const add = (more) => change((now) => [...now, ...more.filter((id) => !now.includes(id))]);
export const remove = (gone) => change((now) => now.filter((id) => !gone.includes(id)));
/** 拿掉一個，回傳復原的函式：放回原來的位置，這段時間加的別的書籤都留著。 */
export function drop(id) {
  const at = read().indexOf(id);
  remove([id]);
  return () => change((now) => (now.includes(id) ? now : [...now.slice(0, at), id, ...now.slice(at)]));
}
/** 照畫面上看到的樣子切換。回傳現在有沒有在書籤裡。 */
export function toggle(id) { const on = !has(id); (on ? add : remove)([id]); return on; }
export const onChange = (f) => listeners.push(f);

// 第一次來，或資料被瀏覽器清掉了：問一次備份（play.js 也用同一份回應），沒問到的話下一頁再問。自己刪光的時候 restored 還在，不會走到這裡。
export const ready = disk.get('restored') ? Promise.resolve() : fetch('/api/saved').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((r) => {
  const old = r.ids;
  disk.put('restored', '1');
  if (old.some((id) => !read().includes(id))) change((now) => [...old, ...now.filter((id) => !old.includes(id))]);
  else backup();
  return r;
}).catch(() => {});

backup(); // 上一頁沒送成的
addEventListener('storage', (e) => { if (e.key === 'knowtopia.saved' || e.key === null) recheck(); }); // 另一個分頁改了
addEventListener('pageshow', (e) => { if (e.persisted) recheck(); }); // 按上一頁回來
addEventListener('pagehide', backup);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') backup(); else recheck(); });
