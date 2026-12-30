// 網站資料的查詢與檢查。建置、Worker、工具共用，不碰檔案系統。
import { ISLES, SUBS } from '../../data/tags.js';
import { SITES } from '../../data/sites.js';
import { normUrl, publicHost } from './url.js';

export { ISLES, SUBS, SITES };
export const TAGS = [...ISLES, ...SUBS];
export const tagOf = (name) => TAGS.find((t) => t.name === name);
export const isleOf = (site) => ISLES.find((i) => i.name === site.tags[0]);
const isleAt = (s) => ISLES.findIndex((i) => i.name === s.tags[0]);
/** 上架中的，新到舊；同一天的照島的順序一座島輪流出一個，才不會連著好幾個都是同一座島。同一座島照檔案裡的順序。 */
export function inOrder(sites) {
  const seen = {}, turn = new Map();
  const on = sites.filter((s) => !s.off); for (const s of on) { const k = s.added + s.tags[0]; turn.set(s, seen[k] = (seen[k] ?? -1) + 1); }
  return on.sort((a, b) => (a.added < b.added ? 1 : a.added > b.added ? -1 : turn.get(a) - turn.get(b) || isleAt(a) - isleAt(b)));
}
export const live = inOrder(SITES);
export const withTag = (name) => live.filter((s) => s.tags.includes(name));
/** 別座島的站：從這座島的下一座開始，一座輪流拿一個。 */
export function elsewhere(isle, n, sites = live, skip = []) {
  const at = ISLES.findIndex((i) => i.name === isle), out = [];
  const piles = [...ISLES.slice(at + 1), ...ISLES.slice(0, at)].map((i) => sites.filter((s) => s.tags[0] === i.name && !skip.includes(s)));
  for (let k = 0; piles.some((p) => p[k]); k++) for (const p of piles) if (p[k]) out.push(p[k]);
  return out.slice(0, n);
}
/** 介紹頁的「下一站」：同一座島排在它後面的先，不夠再到別座島。 */
export function nextSites(site, n = 3, sites = live) {
  const same = sites.filter((s) => s.tags[0] === site.tags[0]), at = same.indexOf(site);
  const near = [...same.slice(at + 1), ...same.slice(0, at)].slice(0, n);
  return [...near, ...elsewhere(site.tags[0], n - near.length, sites)];
}
/** 站裡面某一頁的完整網址。 */
export const startUrl = (site, to) => new URL(to, site.url).href;
export const byId = new Map(SITES.map((s) => [s.id, s]));
export const urlMap = (sites) => new Map(sites.flatMap((s) => [s.url, ...(s.oldUrls || [])].map((u) => [normUrl(u), s])));
export const byUrl = urlMap(SITES);

/** 封面切在 1280×720 畫面的哪一塊。高由比例算：電腦 16:10，手機 4:5。 */
export const COVERS = { wide: { w: 960, h: 600 }, tall: { w: 432, h: 540 } };
export const cropBox = ([left, top, width], { w, h }) => ({ left, top, width, height: Math.floor((width * h) / w) });

const FORMS = ['互動', '圖解', '文章', '工具'];
const len = (s) => [...s].length;
/** 資料哪裡不對，一條一句。has(path) 看檔案在不在。 */
export function checkData({ isles = ISLES, subs = SUBS, sites = SITES, has = () => true } = {}) {
  const bad = [];
  const names = new Set(), slugs = new Set(), ids = new Set(), urls = new Map();
  for (const t of [...isles, ...subs]) {
    if (names.has(t.name)) bad.push(`標籤「${t.name}」重複`);
    if (slugs.has(t.slug) || !/^[a-z0-9-]+$/.test(t.slug)) bad.push(`標籤「${t.name}」的代號 ${t.slug} 重複或格式不對`);
    names.add(t.name); slugs.add(t.slug);
  }
  for (const i of isles) {
    if ([...i.name].length > 4) bad.push(`「${i.name}」：島名最多 4 個字，手機上才放得進一行`);
    if (!has(`isles/${i.slug}.svg`)) bad.push(`「${i.name}」島沒有插圖`);
    if (!/^#[0-9a-f]{6}$/.test(i.color) || !i.about) bad.push(`「${i.name}」島缺顏色或說明`);
  }
  for (const s of sites) {
    const say = (m) => bad.push(`${s.id}：${m}`);
    if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(s.id)) say('代號格式不對');
    if (ids.has(s.id)) say('代號重複');
    ids.add(s.id);
    for (const u of [s.url, ...(s.oldUrls || [])]) {
      const n = normUrl(u);
      if (!n || !publicHost(u)) say(`網址不能用 ${u}`);
      else if (urls.has(n)) say(`網址跟 ${urls.get(n)} 重複 ${u}`);
      else urls.set(n, s.id);
    }
    if (!s.name || !s.line) say('缺站名或介紹');
    else if (len(s.line) > 30) say(`介紹 ${len(s.line)} 字，超過 30`);
    if ((s.can || []).length > 3) say('「在這裡可以」超過 3 點');
    if (!s.off && (!s.key || len(s.key) > 20)) say('key（標題裡別人會搜的說法）沒寫或超過 20 字');
    if (!s.off && (s.more?.length !== 2 || len(s.more.join('')) < 60)) say('more（介紹頁的兩段話）沒寫或太短');
    for (const [name, to] of s.start || []) if (!name || startUrl(s, to).split('/')[2] !== new URL(s.url).host) say(`「先看這些」的「${name}」不在這個站裡`);
    if (!isles.some((i) => i.name === s.tags?.[0])) say(`第一個標籤「${s.tags?.[0]}」不是島`);
    for (const t of s.tags || []) if (!names.has(t)) say(`沒有「${t}」這個標籤`);
    if (!s.forms?.length || s.forms.some((f) => !FORMS.includes(f))) say('形式不對');
    if (!s.langs?.length || typeof s.mobile !== 'boolean' || !s.cost) say('缺介面語言、裝置或費用');
    for (const d of [s.added, s.updated || s.added]) if (!/^\d{4}-\d\d-\d\d$/.test(d) || d < s.added) say('上架或更新的日期不對');
    if (s.off) continue;
    if (![0, 3].includes(s.pics?.length) || s.pics.some((x) => !x || len(x) > 24)) say('pics（介紹頁另外三張圖各在看什麼，24 字內）要剛好 3 句，真的拍不到就寫 []');
    for (const x of ['.jpg', '-wide.webp', '-tall.webp', '-0s.webp', ...(s.pics || []).map((_, i) => i + 1).flatMap((n) => [`-${n}.webp`, `-${n}s.webp`])]) if (!has(`shots/${s.id}${x}`)) say(`缺截圖 ${s.id}${x}`);
    for (const [k, size] of Object.entries(COVERS)) {
      const box = s.crop?.[k]?.length === 3 && s.crop[k].every((n) => Number.isInteger(n) && n >= 0) && cropBox(s.crop[k], size);
      if (!box || !box.width || box.left + box.width > 1280 || box.top + box.height > 720) say(`封面的取景 ${k} 沒寫或超出畫面`);
    }
  }
  return bad;
}
