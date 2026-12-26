// 「我的」：小動物、書籤、看過的、貼紙、島的順序。
import { ISLES, PLAY, SITES } from 'virtual:data';
import { BOOKMARK, row } from '../shared/card.js';
import { BIG, CAPTAIN, DAILY, adopt, canAdopt, feed, nameOf, pet, rename, stage } from '../shared/play.js';
import bookmarks from './bookmarks.js';
import { $, $$, h } from './dom.js';
import isles from './isles.js';
import * as log from './log.js';
import * as play from './play.js';
import { paint } from './save.js';

const sites = new Map(SITES.map((s) => [s.id, s])), byIsle = new Map(ISLES.map((i) => [i.slug, i]));

function tabs() {
  const links = $$('[data-tabs] a'), show = () => {
    const now = links.find((a) => a.hash === location.hash) || links[0];
    for (const a of links) { const on = a === now; if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); $(`[data-tab="${a.hash.slice(1)}"]`).hidden = !on; }
  };
  // 換分頁不用跳動畫面，也不要在上一頁留一堆
  for (const a of links) a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(history.state, '', a.hash); show(); });
  addEventListener('hashchange', show); show();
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
    $('[data-sticker-count]').textContent = `有 ${n} 張，還有 ${all.length - n} 張可以拿。`;
  };
  play.onChange(show); show();
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];
function animal() {
  const nest = $('[data-nest]'), eggs = $('[data-eggs]'), pal = $('[data-pal]'), art = $('img', pal), bubble = $('[data-bubble]'), eat = $('[data-feed]'), form = $('[data-name]'), box = $('#petname'), again = $('[data-rename]');
  let naming = false, was;
  const say = (...text) => { bubble.replaceChildren(...text); bubble.hidden = false; };
  const jump = (cls = 'glad') => { pal.classList.remove('glad', 'grown'); void pal.offsetWidth; pal.classList.add(cls); setTimeout(() => pal.classList.remove(cls), 900); };

  /** 摸牠的時候說的話：看時間、小魚、最近去哪裡、還沒去過哪座島。 */
  function talk() {
    const s = play.state(), p = pet(s), hour = new Date().getHours(), last = log.list().find((x) => x.d === log.dayOf(Date.now()));
    if (stage(p) === 'egg') return say('蛋動了一下。');
    if (hour >= 21 || hour < 5) return say('好晚了，我想睡覺。明天再玩。');
    const fresh = ISLES.filter((i) => !s.got['i-' + i.slug] && SITES.some((x) => !x.off && x.isle === i.slug)), more = [['我們去逛島吧！'], ['今天想學什麼？'], ['摸摸頭，好舒服。']];
    if (fresh.length) { const i = pick(fresh); more.push([`我還沒去過${i.name}島。`, h('a', { href: `/tag/${i.slug}/` }, '帶我去')], [`${i.name}島上有什麼？`, h('a', { href: `/tag/${i.slug}/` }, '去看看')]); }
    if (last) more.push([`「${sites.get(last.id).name}」好玩嗎？`]);
    if (s.fish && p.f < CAPTAIN) more.push(['有小魚！可以給我吃嗎？']);
    if (s.today >= DAILY) more.push(['今天的小魚都拿到了，明天再來。']);
    let line; do line = pick(more); while (line[0] === bubble.firstChild?.textContent);
    say(...line);
  }
  function show() {
    const s = play.state(), p = pet(s);
    nest.hidden = !p; eggs.hidden = !canAdopt(s);
    for (const b of $$('[data-egg]', eggs)) b.hidden = s.pets.some((x) => x.k === b.dataset.egg);
    $('h2', eggs).textContent = p ? '再挑一顆蛋' : '挑一顆蛋';
    const crew = s.pets.slice(0, -1);
    $('[data-crew]').hidden = !crew.length;
    $('[data-crew-list]').replaceChildren(...crew.map((x) => h('li', {}, h('img', { src: PLAY[`${x.k}-captain`], alt: '', width: 72, height: 72 }), nameOf(x))));
    if (!p) return;
    const now = stage(p), src = PLAY[now === 'egg' ? `egg-${p.k}` : `${p.k}-${now}`];
    if (art.getAttribute('src') !== src) art.src = src;
    pal.classList.toggle('egg', now === 'egg');
    pal.setAttribute('aria-label', now === 'egg' ? '摸摸蛋' : `摸摸${nameOf(p)}`);
    $('[data-pet-name]').textContent = now === 'egg' ? '一顆蛋' : nameOf(p);
    const goal = now === 'baby' ? BIG : CAPTAIN, from = now === 'baby' ? 0 : BIG, left = goal - p.f;
    $('[data-pet-state]').textContent = { egg: '去一個站看一分鐘，再回來，蛋就會孵出來。', baby: `還是寶寶。再吃 ${left} 條小魚就長大。`, big: `長大了！再吃 ${left} 條小魚就當船長。`, captain: '當船長了！' }[now];
    const meter = $('[data-meter]'); meter.hidden = now === 'egg' || now === 'captain';
    meter.replaceChildren(...(meter.hidden ? [] : Array.from({ length: goal - from }, (_, i) => h('img', { src: PLAY.fish, alt: '', width: 26, height: 15, class: i < p.f - from ? 'yes' : '' }))));
    eat.hidden = meter.hidden; eat.disabled = !s.fish; $('[data-fish]').textContent = s.fish ? `還有 ${s.fish} 條` : '沒有了';
    $('[data-get]').hidden = now === 'captain' || !!s.fish; $('[data-get]').textContent = now === 'egg' ? '去逛島' : s.today >= DAILY ? '今天的小魚拿完了，明天再來' : '去逛島，拿小魚';
    $('[data-get]').toggleAttribute('data-full', now !== 'egg' && s.today >= DAILY);
    again.hidden = now === 'egg' || naming; form.hidden = !(naming || (now !== 'egg' && !p.n && was === 'egg'));
    if (was === 'egg' && now !== 'egg') { say('我出來了！'); jump('grown'); }
    was = now;
  }
  eggs.addEventListener('click', (e) => { const k = e.target.closest('[data-egg]')?.dataset.egg; if (!k) return; was = undefined; play.act(adopt, k); bubble.hidden = true; pal.focus(); jump(); });
  pal.addEventListener('click', () => { jump(); talk(); });
  eat.addEventListener('click', () => {
    const news = play.act(feed, log.dayOf(Date.now())), grew = news[0]?.grew;
    if (!news.length) return;
    const bite = h('img', { class: 'bite', src: PLAY.fish, alt: '', width: 44, height: 25 }); pal.after(bite); setTimeout(() => bite.remove(), 600);
    jump(grew ? 'grown' : 'glad'); say(grew === 'big' ? '我長大了！' : grew === 'captain' ? '我是船長！' : pick(['好吃！', '謝謝你！', '還要還要。', '啊姆！']));
    if (eat.disabled || eat.hidden) pal.focus();
  });
  again.addEventListener('click', () => { naming = true; show(); box.value = pet(play.state()).n; box.focus(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); naming = false; was = 'named'; play.act(rename, box.value); show(); form.hidden = true; say(`我叫${nameOf(pet(play.state()))}！`); jump(); again.focus(); });
  play.onChange(show); show();
}

export default function my() {
  tabs(); animal(); bookmarks(); seen(); stickers();
  isles(() => play.earn('map'));
}
