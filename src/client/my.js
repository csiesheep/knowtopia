// 「我的」：我的島、書籤、看過的、貼紙、推薦、設定。只有這一頁會載入這個檔案。
import { SITES } from 'virtual:data';
import { BOOKMARK, row } from '../shared/card.js';
import { HATS, sketch } from '../shared/play.js';
import bookmarks from './bookmarks.js';
import * as disk from './disk.js';
import { $, $$ } from './dom.js';
import isles from './isles.js';
import * as log from './log.js';
import { on } from './look.js';
import myisle from './myisle.js';
import * as play from './play.js';
import recommend from './recommend.js';
import { paint } from './save.js';
import settings from './settings.js';
import { home, mine } from './track.js';

const sites = new Map(SITES.map((s) => [s.id, s]));

const PLAYFUL = ['#home', '#stickers'], PASSING = ['#recommend', '#settings']; // 關掉小動物就不見的；辦完事就走的，不用記得
/** 打開上次看的那一頁：只用書籤的人，一點「我的」就是書籤。first：第一次打開某一頁的時候要做的事。 */
function tabs(island, first) {
  const links = $$('[data-tabs] a'), hash = () => (location.hash === '#isles' ? '#settings' : location.hash); // 島的順序在設定裡
  function show() {
    const open = links.filter((a) => !on('nopets') || !PLAYFUL.includes(a.hash));
    const now = open.find((a) => a.hash === hash()) || open.find((a) => a.hash === '#' + disk.get('tab')) || open[0];
    for (const a of links) { const yes = a === now; if (yes) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); for (const x of $$(`[data-tab="${a.hash.slice(1)}"]`)) x.hidden = !yes; }
    if (now === links[0]) island.show(); else island.leave();
    first[now.hash]?.(); delete first[now.hash];
  }
  // 換分頁不用跳動畫面，也不要在上一頁留一堆
  for (const a of links) a.addEventListener('click', (e) => { e.preventDefault(); if (!PASSING.includes(a.hash)) disk.put('tab', a.hash.slice(1)); history.replaceState(history.state, '', a.hash); show(); });
  const jump = () => { if (location.hash === '#isles') $('#isles').scrollIntoView({ behavior: 'instant' }); };
  addEventListener('hashchange', () => { if (!links.some((a) => a.hash === hash())) return; show(); scrollTo({ top: 0, behavior: 'instant' }); jump(); }); // 「跳到內容」不算換分頁
  show(); jump();
}

function seen() {
  const box = $('[data-seen]'), none = $('[data-seen-none]'), clear = $('[data-seen-clear]'), said = $('[data-seen-said]'), undo = $('[data-seen-undo]');
  let back;
  const when = (day) => { const now = Date.now(); return day === log.dayOf(now) ? '今天' : day === log.dayOf(now - 86400e3) ? '昨天' : day.slice(5).split('-').map(Number).join('/'); };
  function show() {
    const all = log.list(), days = [...new Set(all.map((x) => log.dayOf(x.at)))];
    box.innerHTML = days.map((d) => `<h2 class="typed day">${when(d)}</h2><ul class="saved">${all.filter((x) => log.dayOf(x.at) === d).map((x) => row(sites.get(x.id), { more: `<button type="button" class="save" data-save="${x.id}">${BOOKMARK}</button>` })).join('')}</ul>`).join('');
    paint(box); none.hidden = all.length > 0; clear.hidden = !all.length;
  }
  clear.addEventListener('click', () => { back = log.clear(); show(); said.textContent = '清掉了。'; undo.hidden = false; undo.focus(); });
  undo.addEventListener('click', () => { back(); show(); said.textContent = ''; undo.hidden = true; });
  addEventListener('pageshow', (e) => { if (e.persisted) show(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !box.contains(document.activeElement)) show(); });
  show();
}

function stickers() {
  const all = $$('[data-sticker]');
  const show = () => {
    const { got } = play.state(); let n = 0;
    for (const li of all) {
      const day = got[li.dataset.sticker], small = $('small', li);
      li.dataset.how ||= small.textContent; li.classList.toggle('got', !!day); n += !!day;
      small.textContent = day ? `${day.slice(5).split('-').map(Number).join('/')} 拿到` : li.dataset.how;
    }
    const hat = Object.values(HATS).find(([, need]) => need > n);
    $('[data-sticker-count]').textContent = `有 ${n} 張，還有 ${all.length - n} 張可以拿。` + (hat ? `再 ${hat[1] - n} 張，小動物就多一頂${hat[0]}。` : '');
  };
  play.onChange(show); show();
}

export default function my() {
  mine('open');
  // 佈置到一半不用一直記，停下來再記
  let timer; const look = () => home(sketch(play.state()));
  look(); play.onChange(() => { clearTimeout(timer); timer = setTimeout(look, 2000); });
  const island = myisle();
  bookmarks(); seen(); stickers(); settings(); isles(() => play.earn('map'));
  tabs(island, { '#recommend': recommend });
}
