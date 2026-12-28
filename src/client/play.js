// 貼紙、小動物和我的島：把規則（shared/play.js）接到存檔、備份和畫面。沒挑蛋的人，除了一次「漂來一顆蛋」，不會看到任何訊息。
import { ISLES, PLAY, SITES } from 'virtual:data';
import * as rules from '../shared/play.js';
import * as disk from './disk.js';
import { $$, h, post } from './dom.js';
import { dayOf, note } from './log.js';
import { on } from './look.js';
import * as store from './store.js';
import { mine } from './track.js';

const live = SITES.filter((s) => !s.off), isleOf = new Map(live.map((s) => [s.id, s.isle]));
const open = ISLES.map((i) => i.slug).filter((i) => live.some((s) => s.isle === i));
const NAMES = Object.fromEntries([...rules.STICKERS, ...ISLES.map(rules.isleSticker)].map((x) => [x.id, x.name]));
const json = (key) => { try { return JSON.parse(disk.get(key)); } catch { return null; } };
export const today = () => dayOf(Date.now());
export const art = (name) => `${PLAY}/${name}.svg`;
const svgs = new Map(); // 名字 → 讀好的圖，或正在讀
const load = (name) => {
  if (!svgs.has(name)) svgs.set(name, fetch(art(name)).then((r) => (r.ok ? r.text() : Promise.reject())).then((text) => { const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement; svg.setAttribute('aria-hidden', 'true'); svgs.set(name, svg); return svg; }).catch(() => { svgs.delete(name); }));
  return svgs.get(name);
};
/** 讀好的一張圖（SVG 元素）；讀不到是 undefined。 */
export const svgOf = async (name) => load(name);
/** 把一張圖畫進 box，眼睛、尾巴才會自己動。還沒讀到就先放普通的圖；讀不到也還有圖看。next：等一下會用到的，先讀好。 */
export function draw(box, name, next) {
  if (box.dataset.art !== name) {
    box.dataset.art = name;
    const put = (svg) => { if (svg && box.dataset.art === name) box.replaceChildren(document.importNode(svg, true)); }, got = load(name);
    if (got instanceof Element) put(got); else { if (!box.firstChild) box.append(h('img', { src: art(name), alt: '', draggable: 'false' })); got.then(put); }
  }
  if (next) load(next);
}
const listeners = [];
const CARE = [rules.adopt, rules.feed, rules.wear, rules.rename], DECOR = [rules.place, rules.stow, rules.swap, rules.ground, rules.nameHome];

export const state = () => rules.clean(json('play'));
export const onChange = (f) => listeners.push(f);
/** 做一個動作：每次都從最新的改起（可能同時開著別的分頁），存起來，再把發生的事說出來。 */
export function act(rule, ...args) {
  if (CARE.includes(rule)) mine('pet'); else if (DECOR.includes(rule)) mine('decor');
  const s = state(), was = JSON.stringify(s), news = [...rules.come(s, today()), ...rule(s, ...args)];
  if (JSON.stringify(s) !== was) { disk.put('play', JSON.stringify(s)); disk.put('play-dirty', '1'); backup(); listeners.forEach((f) => f()); }
  for (const n of news) { if (n.adopted) mine('egg'); if (n.hatched) mine('hatch'); if (n.grew) mine('grow'); }
  if (news.length) { disk.put('news', JSON.stringify([...(json('news') || []), ...news])); setTimeout(tell, 350); }
  return news;
}
export const earn = (id) => act(rules.earn, id, today());

// 備份跟書籤一樣放在伺服器設的 cookie：iPhone 會清掉太久沒來的網站的資料，小動物不能就這樣不見
let timer;
function backup() {
  clearTimeout(timer);
  timer = setTimeout(send, 500);
}
function send() {
  if (!disk.get('restored') || !disk.get('play-dirty')) return;
  const text = rules.pack(state());
  post('/api/saved', { play: text }, 'PUT').then((r) => { if (r.ok && rules.pack(state()) === text) disk.put('play-dirty', ''); }).catch(() => {});
}
addEventListener('pagehide', send);

/** 打開作者的網站。 */
export function went(id) {
  const days = note(id, true);
  disk.put('left', JSON.stringify({ at: Date.now(), isle: isleOf.get(id) }));
  act(rules.went, { isle: isleOf.get(id), days }, open, today());
}
/** 回到這裡了。 */
function back() {
  const left = json('left'), ms = left?.at ? Date.now() - left.at : 0;
  if (ms >= rules.STAY) { disk.put('left', ''); act(rules.back, { ms, isle: left.isle }, today(), Math.random()); }
  else { if (ms > 0) disk.put('left', JSON.stringify({ had: ms, isle: left.isle })); act(() => []); } // 只是回來看一眼：時間先記著，再過去就接著算。也看看是不是新的一天了
  tell();
}
function away() { const left = json('left'); if (left?.had) disk.put('left', JSON.stringify({ at: Date.now() - left.had, isle: left.isle })); }
const asked = () => { const v = json('asked'); return Array.isArray(v) ? v : []; };
export function ask(q) {
  const words = asked();
  if (words.length >= 5 || words.includes(q)) return;
  disk.put('asked', JSON.stringify([...words, q]));
  if (words.length === 4) earn('scope');
}

// ---- 說出來 ----
let shown;
function tell() {
  if (document.visibilityState !== 'visible') return; // 人還在作者的網站，回來再說
  const news = json('news') || [], s = state(), home = document.querySelector('[data-home]'), here = !!home && !home.hidden; // 正看著島，就在島上說
  if (!news.length) return;
  disk.put('news', '');
  if (on('nopets')) return; // 設定裡關掉了：照樣記著，只是不說
  const stickers = news.filter((n) => n.sticker).map((n) => n.sticker), fish = news.filter((n) => n.fish).length, hatched = news.find((n) => n.hatched)?.hatched, egg = news.some((n) => n.egg), found = news.filter((n) => n.found && n.isle);
  if (!s.pets.length && !egg) return; // 沒有要玩的人不打擾；貼紙還是記著，在「我的」看得到
  const said = [];
  if (egg) said.push('海上漂來一顆蛋！');
  if (hatched && !here) said.push('蛋孵出來了！快回島上看是誰。');
  if (found.length && !here) said.push(hatched ? '還撿到一個禮物。' : `${rules.nameOf(rules.pet(s))}在${ISLES.find((i) => i.slug === found[0].isle)?.name || ''}島撿到一個禮物。`);
  if (fish && !here && !hatched) said.push(`拿到 ${fish} 條小魚。`);
  if (stickers.length && !egg) said.push(stickers.length === 1 ? `拿到貼紙「${NAMES[stickers[0]]}」。` : `拿到 ${stickers.length} 張貼紙。`);
  if (!said.length) return;
  const src = art(egg ? 'egg-turtle' : hatched && !here ? 'egg-' + hatched : found.length && !here ? 'gift' : stickers.length ? 'sticker-' + stickers[0] : 'fish');
  shown?.remove();
  shown = h('div', { class: 'toast', role: 'status' }, h('img', { src, alt: '', width: 56, height: 56 }), h('p', {}, said.join('')));
  if (!here) shown.append(h('a', { href: stickers.length && !hatched && !fish && !egg ? '/my/#stickers' : '/my/#home' }, '去看看'));
  const close = h('button', { type: 'button', 'aria-label': '關掉' }, '×'), box = shown;
  close.addEventListener('click', () => box.remove()); box.append(close);
  document.body.append(box);
  if (!egg) setTimeout(() => { if (!box.matches(':hover,:focus-within')) box.remove(); }, 8000);
}

/** 小動物坐上船。 */
export function aboard() {
  const p = !on('nopets') && rules.pet(state()), egg = p && !p.d[0];
  for (const boat of $$('.boat')) {
    boat.querySelector('image')?.remove(); boat.classList.toggle('manned', !!p);
    if (!p) continue;
    const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    for (const [k, v] of Object.entries({ href: art(egg ? 'egg-' + p.k : `${p.k}-aboard`), ...(egg ? { x: 21, y: 8, width: 24, height: 27 } : { x: 20, y: 7, width: 25, height: 27 }) })) img.setAttribute(k, v);
    boat.insertBefore(img, boat.lastElementChild);
  }
}

export default function play() {
  act(() => []);
  if (store.ids().length >= 5) earn('chest');
  store.onChange(() => { if (store.ids().length >= 5) earn('chest'); });
  onChange(aboard); aboard();
  store.ready.then((r) => {
    const old = r?.play && rules.unpack(r.play);
    if (old) act(rules.restore, old, today()); else send();
  });
  back();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { back(); listeners.forEach((f) => f()); } else away(); });
  addEventListener('pageshow', (e) => { if (e.persisted) { aboard(); listeners.forEach((f) => f()); back(); } });
  addEventListener('storage', (e) => { if (e.key === 'knowtopia.play') listeners.forEach((f) => f()); });
}
