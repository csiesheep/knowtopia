// 我的島：小動物在島上走來走去，摸牠、餵牠、丟球給牠、幫牠戴帽子；撿回來的東西可以自己擺。
import { ISLES, SITES } from 'virtual:data';
import * as rules from '../shared/play.js';
import { light, moon, weather } from '../shared/sky.js';
import { BIG, CAPTAIN, DAILY, FINDS, GROUNDS, HATS, PETS, ROOM, THINGS, TRAITS, nameOf, pet, stage } from '../shared/play.js';
import * as disk from './disk.js';
import { $, $$, h } from './dom.js';
import * as log from './log.js';
import { still } from './look.js';
import { LIT, moonArt, postcard } from './photo.js';
import { act, art, draw, onChange, state, today } from './play.js';
import { mine } from './track.js';
import { ANY, BY_PET, BY_TRAIT, BY_WEATHER, CATCH, ISLE_NAMES, PET_NAMES, STORY, WEATHER, YUM, pick } from './talk.js';

const siteName = new Map(SITES.map((s) => [s.id, s.name]));
const nightly = () => light(new Date()) === 'night';
const nests = [4, 5, 4].flatMap((n, row) => Array.from({ length: n }, (_, i) => [50 + (i - (n - 1) / 2) * 16.5, [33, 58, 82][row]])); // 13 顆蛋排三排
const near = (y) => 0.82 + (y / 100) * 0.36; // 靠近我們的大一點

export default function myisle() {
  const sea = $('.sea'), box = $('[data-home]'), field = $('[data-field]'), soil = $('[data-soil]'), bubble = $('[data-bubble]'), panel = $('[data-panel]'), tray = $('[data-tray]'), shelf = $('[data-shelf]');
  const plaque = $('[data-plaque]'), eat = $('[data-feed]'), toss = $('[data-ball]'), dress = $('[data-dress]'), fix = $('[data-fix]'), sheet = $('[data-ask]'), nest = $('[data-nest]'), peek = $('[data-peek]');
  const things = new Map(); // 島上的東西：id → { el, x, y }
  let pal, mode = '', picked = '', hold = '', ball, quiet, hush, drag; // pal：島上的小動物（一次一隻）{ k, el, x, y }；hold：島上擺滿了，等著換上去的

  function at(one, x, y) { Object.assign(one, { x, y }); Object.assign(one.el.style, { left: x + '%', top: y + '%', zIndex: Math.round(y) + 1 }); }
  function confetti(x, y) {
    if (still.matches) return;
    const bits = h('div', { class: 'bits', 'aria-hidden': 'true' }); Object.assign(bits.style, { left: x + '%', top: y - 22 + '%' });
    for (let i = 0; i < 18; i++) {
      const bit = h('i', { class: 'c' + (i % 5) }), a = (i / 18) * 6.28, d = 50 + Math.random() * 60; bits.append(bit);
      bit.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * 0.7 - 30}px) rotate(${d * 5}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d * 0.7 + 50}px) rotate(${d * 8}deg)`, opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    field.append(bits); setTimeout(() => bits.remove(), 1400);
  }
  function hearts(one) {
    if (still.matches) return;
    const box = h('div', { class: 'hearts', 'aria-hidden': 'true' }); Object.assign(box.style, { left: one.x + '%', top: one.y - 24 + '%' });
    for (let i = 0; i < 3; i++) { const x = h('i', {}, '♥'); x.style.setProperty('--x', `${(i - 1) * 26 + Math.random() * 10}px`); x.style.setProperty('--r', `${(i - 1) * 18}deg`); x.style.animationDelay = i * 0.12 + 's'; box.append(x); }
    field.append(box); setTimeout(() => box.remove(), 1500);
  }
  const ends = new WeakMap(); // 連著點的時候，前一次的時間到了不要把這一次停掉
  const once = (el, cls, ms = 1200) => { const t = ends.get(el) || ends.set(el, {}).get(el); clearTimeout(t[cls]); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); t[cls] = setTimeout(() => el.classList.remove(cls), ms); };

  // ---- 天空 ----
  /** 換了時間或天氣才重畫。 */
  function air() {
    const now = new Date(), k = light(now), w = weather(now), heaven = $('[data-heaven]'), falling = $('[data-falling]');
    if (sea.dataset.sky === k && sea.dataset.weather === w) return false;
    Object.assign(sea.dataset, { sky: k, weather: w });
    const pic = (name, cls) => h('img', { class: cls, src: art(name), alt: '' }), bits = (n) => Array.from({ length: n }, () => h('i')), wet = w === 'rain' || w === 'snow', cloud = wet ? 'sky-rain' : 'sky-cloud', night = k === 'night';
    heaven.replaceChildren(...(night && !wet ? [luna(now)] : []), ...(w === 'rainbow' ? [pic('sky-rainbow', 'bow')] : []), ...(wet || w === 'cloud' ? [pic(cloud, 'cloud'), pic(cloud, 'cloud'), pic(cloud, 'cloud')] : []));
    falling.className = `falling w-${w}`; falling.replaceChildren(...bits(wet ? 2 : night ? 10 : 0));
    $('[data-puddles]').replaceChildren(...bits(w === 'rain' ? 8 : 0)); $('[data-frost]').hidden = w !== 'snow'; if (w === 'snow') $('[data-frost]').src = art('g-snow');
    $('[data-air]').textContent = `${{ day: '現在是白天', dusk: '現在是傍晚', night: '現在是晚上' }[k]}，${WEATHER[w]}。${night && !wet ? `今晚是${moon(now).name}。` : ''}`;
    return true;
  }
  /** 今晚真的月亮長這樣。 */
  function luna(now) { const { turn, name } = moon(now), el = h('span', { class: 'moon' }, h('small', {}, name)); el.insertAdjacentHTML('afterbegin', moonArt(turn)); return el; }

  // ---- 說話、表情 ----
  function say(one, ...text) {
    clearTimeout(hush); bubble.replaceChildren(...text); bubble.hidden = false;
    const x = Math.max(30, Math.min(70, one.x)); // 泡泡不要超出畫面，尖尖的地方還是對著牠
    Object.assign(bubble.style, { left: x + '%', bottom: Math.min(104, 138 - one.y) + '%' }); bubble.style.setProperty('--tail', `${50 + (one.x - x) * 1.7}%`);
    quiet = Date.now() + 6000;
    hush = setTimeout(() => { if (!bubble.matches(':hover,:focus-within')) bubble.hidden = true; }, 7000);
  }
  function face(one, mood, ms) {
    const p = pet(state()); if (!p) return; // 笑到一半，資料被清掉了
    const st = stage(p), name = `${p.k}-${st === 'baby' ? 'baby' : 'big'}`;
    draw($('.me', one.el), st === 'egg' ? 'egg-' + p.k : name + (mood || (nightly() ? '-nap' : '')), st !== 'egg' && name + '-glad');
    clearTimeout(one.mood); one.mood = ms ? setTimeout(() => { one.mood = 0; face(one); }, ms) : 0;
  }
  const happy = (one, cls = 'glad') => { face(one, '-glad', 1300); once(one.el, cls); }; // glad 跳一下、poked 被摸了晃一晃、yum 吞下去
  function talk(one) {
    const s = state(), p = pet(s), last = log.list().find((x) => x.d === today());
    if (stage(p) === 'egg') return say(one, '蛋動了一下。');
    if (nightly()) return say(one, '呼……好晚了，明天再玩。');
    if (!s.home.n && Math.random() < 0.6) { const b = h('button', { type: 'button', 'data-rename-home': true }, '取名字'); return say(one, '這座島叫什麼名字？', b); }
    const fresh = ISLES.filter((i) => !s.got['i-' + i.slug] && SITES.some((x) => !x.off && x.isle === i.slug)), more = [...BY_TRAIT[p.t], ...BY_PET[p.k], ...BY_PET[p.k], ...ANY, ...BY_WEATHER[weather(new Date())], ...BY_WEATHER[weather(new Date())]].map((x) => [x]);
    if (fresh.length) { const i = pick(fresh); more.push([`我還沒去過${i.name}島。`, h('a', { href: `/tag/${i.slug}/` }, '帶我去')]); }
    if (last) more.push([`「${siteName.get(last.id)}」好玩嗎？`]);
    if (s.fish && p.f < CAPTAIN) more.push(['有小魚！可以吃嗎？']);
    if (s.home.put.length) more.push([`我喜歡這個${THINGS[pick(s.home.put)[0]][0]}。`]);
    let line; do line = pick(more); while (line[0] === bubble.firstChild?.textContent);
    say(one, ...line);
  }

  // ---- 走路 ----
  function walk(one, x, y, then) {
    [x, y] = rules.inside(x, y); clearTimeout(one.trip);
    const far = Math.hypot(x - one.x, (y - one.y) * 0.55), ms = still.matches ? 0 : Math.max(350, far * 62), down = y > one.y;
    one.el.style.transitionDuration = ms + 'ms'; one.el.classList.toggle('left', x < one.x); one.el.classList.toggle('walking', ms > 0);
    const z = one.el.style.zIndex; at(one, x, y); if (!down) one.el.style.zIndex = z; // 往後走的，走到了才換到後面
    one.trip = setTimeout(() => { one.el.classList.remove('walking'); at(one, x, y); then?.(); }, ms);
  }
  function stroll() {
    setTimeout(stroll, 2600 + Math.random() * 2600);
    if (!pal || pal.egg || still.matches || mode || box.hidden || ball || nightly() || Date.now() < quiet || sea.classList.contains('away') || document.visibilityState !== 'visible' || sheet.open || peek.open) return;
    walk(pal, pal.x + (Math.random() - 0.5) * 46, pal.y + (Math.random() - 0.5) * 40);
  }

  // ---- 球 ----
  function kick(x, y) {
    [x, y] = rules.inside(x, y); const one = pal; if (!one || one.egg) return;
    if (nightly()) return say(one, '好晚了，明天再玩球。');
    if (!ball) { ball = { el: h('img', { class: 'ball', src: art('ball'), alt: '', width: 56, height: 56 }) }; field.append(ball.el); at(ball, one.x, one.y); void ball.el.offsetWidth; }
    clearTimeout(ball.gone); bubble.hidden = true; at(ball, x, y); once(ball.el, 'tossed', 700);
    walk(one, x + (x < one.x ? 7 : -7), y - 1, () => { happy(one); ball.n = (ball.n || 0) + 1; if (ball.n % 3 === 1) say(one, pick(CATCH, bubble.textContent)); });
    ball.gone = setTimeout(() => { ball.el.remove(); ball = null; }, 9000);
  }

  // ---- 取名字 ----
  let named;
  function ask(title, src, old, ideas, save) {
    $('[data-ask-title]').textContent = title; $('[data-ask-art]').src = src; const box = $('#newname'); box.value = old;
    $('[data-ask-idea]').onclick = () => { box.value = pick(ideas, box.value); }; named = save; sheet.showModal(); box.focus();
  }
  $('form', sheet).addEventListener('submit', (e) => { if (e.submitter?.value === 'ok') named(rules.shortName($('#newname').value)); }); // 視窗會自己關
  const askPet = () => { const { k, n } = pet(state()); ask('幫牠取個名字', art($('.me', pal.el).dataset.art), n, PET_NAMES, (name) => { act(rules.rename, k, name); if (pal.k !== k) return; happy(pal); say(pal, name ? `我叫${name}！` : `我是${PETS[k]}。`); }); };
  const askHome = () => ask('幫島取個名字', art('g-' + state().home.g), state().home.n, ISLE_NAMES, (name) => { act(rules.nameHome, name); once(plaque, 'glad'); if (pal && !pal.egg && name) say(pal, `${name}，我喜歡！`); });

  // ---- 畫面 ----
  const button = (cls, name, label, pic, ...more) => { const me = h('span', { class: 'me' }); if (pic) draw(me, pic); return h('button', { type: 'button', class: cls, 'aria-label': label, ...name }, h('span', { class: 'bod' }, me, ...more)); };
  function show() {
    const s = state(), last = pet(s), first = !last;
    air(); soil.src = art('g-' + s.home.g);
    plaque.hidden = first; $('b', plaque).textContent = s.home.n || '幫島取名字';
    // 東西
    for (const [id, one] of things) if (!s.home.put.some((x) => x[0] === id)) { one.el.remove(); things.delete(id); if (picked === id) picked = ''; }
    for (const [id, x, y, f] of s.home.put) {
      let one = things.get(id);
      if (!one) { one = { id, el: button(LIT.includes(id) ? 'thing lit' : 'thing', { 'data-thing': id }, THINGS[id][0], 't-' + id) }; field.append(one.el); things.set(id, one); }
      if (drag?.one !== one) at(one, x, y); one.el.style.width = THINGS[id][2] * near(y) + '%'; one.el.classList.toggle('flip', !!f); one.el.classList.toggle('chosen', picked === id); one.el.setAttribute('aria-label', THINGS[id][0] + (mode === 'fix' ? '，按方向鍵可以移動' : ''));
    }
    // 小動物
    if (pal && pal.k !== last?.k) { clearTimeout(pal.trip); clearTimeout(pal.mood); pal.el.remove(); pal = undefined; bubble.hidden = true; }
    if (last) {
      const p = last, st = stage(p);
      if (!pal) { pal = { k: p.k, el: button('pal p-' + p.k, { 'data-pal': p.k }, '', '', h('img', { class: 'hat', alt: '', hidden: true, width: 120, height: 136 })) }; field.append(pal.el); at(pal, 50, 56); }
      // data-ate：寶寶頭上的草，吃幾條就長到哪
      pal.egg = st === 'egg'; const { classList: is } = pal.el; is.toggle('egg', pal.egg); is.toggle('baby', st === 'baby'); is.toggle('hatted', !!p.h); is.toggle('nap', nightly() && !pal.egg); pal.el.dataset.ate = Math.min(p.f, 4);
      pal.el.setAttribute('aria-label', pal.egg ? '摸摸蛋' : `摸摸${nameOf(p)}`);
      if (weather(new Date()) === 'rain') { if (!$('.leaf', pal.el)) $('.bod', pal.el).prepend(h('img', { class: 'leaf', src: art('leaf'), alt: '' })); } else $('.leaf', pal.el)?.remove();
      if (!pal.busy) { if (!pal.mood || pal.egg) face(pal); const hat = $('.hat', pal.el); hat.hidden = !p.h; if (p.h) hat.src = art('hat-' + p.h); }
    }
    // 還沒打開的禮物
    let gift = $('[data-gift]', field);
    if (s.gifts.length && !gift) { gift = button('thing gift', { 'data-gift': true }, '打開禮物', 'gift'); field.append(gift); const [x, y] = rules.spot(s, pal ? [[pal.x, pal.y]] : []); at({ el: gift }, x, y); gift.style.width = 15 * near(y) + '%'; } else if (!s.gifts.length) gift?.remove();
    // 第一顆蛋直接在島上挑；之後按「再挑一顆蛋」，在下面挑
    const kinds = Object.keys(PETS);
    if (!first) $$('.nestegg', field).forEach((x) => x.remove());
    else if (!$('.nestegg', field)) kinds.forEach((k, i) => { const el = h('button', { type: 'button', class: 'nestegg', 'data-egg': k, 'aria-label': `第 ${i + 1} 顆蛋，看看裡面是誰` }, h('img', { src: art('egg-' + k), alt: '', width: 120, height: 136 })); field.append(el); at({ el }, ...nests[i]); });
    $('[data-first]').hidden = !first; panel.hidden = first || !!mode; tray.hidden = !mode; box.classList.toggle('fixing', mode === 'fix');
    if (!first) { status(s); if (mode) stock(s); }
    around(s); zoo(s); cheer(s);
  }
  function status(s) {
    const p = pet(s), st = stage(p), goal = st === 'baby' ? BIG : CAPTAIN, from = st === 'baby' ? 0 : BIG, meter = $('[data-meter]');
    $('[data-pet-name]').textContent = st === 'egg' ? PETS[p.k] + '蛋' : nameOf(p); $('[data-rename]').hidden = st === 'egg';
    $('[data-pet-kind]').textContent = st === 'egg' ? '' : TRAITS[p.t] + PETS[p.k];
    $('[data-pet-state]').textContent = { egg: `去一個站看一分鐘再回來，${PETS[p.k]}就會孵出來。`, baby: `再吃 ${goal - p.f} 條小魚就長大。`, big: `再吃 ${goal - p.f} 條小魚，會有驚喜。`, captain: '當船長了！' }[st];
    meter.hidden = st === 'egg' || st === 'captain';
    if (!meter.hidden) meter.replaceChildren(...Array.from({ length: goal - from }, (_, i) => h('img', { src: art('fish'), alt: '', width: 26, height: 15, class: i < p.f - from ? 'yes' : '' })));
    toss.disabled = dress.disabled = st === 'egg';
    $('small', eat).textContent = s.fish ? `${s.fish} 條` : '沒有魚'; eat.disabled = !s.fish || !rules.hungry(p);
    nest.hidden = !rules.canAdopt(s); nest.textContent = rules.eggOf(s) ? '換一顆蛋' : '再挑一顆蛋';
  }

  // ---- 孵出來、長大 ----
  function cheer(s) {
    if (box.hidden || document.visibilityState !== 'visible') return; // 看得到的時候才孵
    let seen; try { seen = JSON.parse(disk.get('cheered')) || {}; } catch { seen = {}; }
    const p = pet(s); if (!p || seen[p.k] === stage(p)) return;
    disk.put('cheered', JSON.stringify({ ...seen, [p.k]: stage(p) })); if (seen[p.k]) party(p);
  }
  function party(p) {
    const st = stage(p), one = pal; one.busy = true;
    const ta = () => { one.busy = false; if (pal !== one) return; // 剛好換了別隻來
      face(one, '-glad', 2500); show(); once(one.el, 'grown'); confetti(one.x, one.y); };
    if (st === 'baby') {
      draw($('.me', one.el), 'egg-' + p.k); one.el.classList.add('hatching'); one.el.classList.remove('baby');
      setTimeout(() => { one.el.classList.remove('hatching'); ta(); if (pal !== one) return; say(one, '我出來了！'); setTimeout(() => { if (!sheet.open && pal === one && !pet(state()).n && !box.hidden && document.visibilityState === 'visible') askPet(); }, still.matches ? 0 : 1900); }, still.matches ? 0 : 1500);
    } else { ta(); say(one, st === 'big' ? '我長大了！可以戴帽子了！' : '我是船長！'); }
  }

  // ---- 佈置、打扮 ----
  function stock(s) {
    const name = picked && THINGS[picked][0], card = (props, src, text, sub) => h('button', { type: 'button', ...props }, h('img', { src, alt: '', width: 72, height: 68 }), h('b', {}, text), sub && h('small', {}, sub));
    for (const b of $$('[data-turn],[data-stow]', tray)) b.hidden = !picked;
    const left = shelf.scrollLeft, held = shelf.contains(document.activeElement) && document.activeElement.dataset.id;
    if (mode === 'eggs') {
      const now = rules.eggOf(s);
      $('[data-tray-say]').textContent = '點一顆蛋，先看看裡面是誰。';
      shelf.replaceChildren(...wait(s).map((k) => card({ 'data-id': k, 'data-egg': k, 'aria-pressed': String(now?.k === k) }, art('egg-' + k), PETS[k], now?.k === k && '現在這顆')));
    } else if (mode === 'fix') {
      const have = Object.keys(THINGS).filter((id) => s.have[id] && !s.gifts.includes(id)), out = (id) => s.home.put.some((x) => x[0] === id), lack = Object.keys(THINGS).filter((id) => !s.have[id] && (!THINGS[id][1] || SITES.some((x) => !x.off && x.isle === THINGS[id][1]))); // 還沒開放的島，東西先不說
      const full = rules.full(s), n = `擺了 ${s.home.put.length}/${ROOM} 樣。`;
      $('[data-tray-say]').textContent = hold ? `${THINGS[hold][0]}要跟哪一樣換？點島上的東西。` : picked ? name : n + (have.every(out) ? '點島上的東西，再點要放的地方。用拖的也可以。' : full ? '點一樣新的，就能跟島上的換。' : '點一樣東西，把它擺到島上。');
      shelf.replaceChildren(...have.filter((id) => !out(id)).map((id) => card({ 'data-id': id, 'data-take': id, 'aria-pressed': full && String(hold === id) }, art('t-' + id), THINGS[id][0])),
        ...Object.entries(GROUNDS).map(([g, text]) => card({ 'data-id': g, 'data-ground': g, 'aria-pressed': String(s.home.g === g) }, art('g-' + g), text)),
        ...lack.map((id) => { const isle = ISLES.find((i) => i.slug === THINGS[id][1]); return h(isle ? 'a' : 'div', { class: 'lack', href: isle && `/tag/${isle.slug}/` }, h('img', { src: art('t-' + id), alt: '', width: 72, height: 68 }), h('b', {}, THINGS[id][0]), h('small', {}, isle ? `去${isle.name}島` : '海上會漂來')); }));
    } else {
      const p = pet(s), n = Object.keys(s.got).length, grown = p.f >= BIG;
      $('[data-tray-say]').textContent = grown ? `幫${nameOf(p)}挑一頂帽子。` : `${nameOf(p)}還是寶寶，長大才戴得住帽子。`;
      shelf.replaceChildren(card({ 'data-id': 'none', 'data-hat': '', 'aria-pressed': String(!p.h), disabled: !grown }, art(`${p.k}-big`), '不戴'), ...Object.entries(HATS).filter(([id]) => id !== 'captain' || rules.canWear(s, p, id)).map(([id, [text, need]]) => { // 船長帽是驚喜，拿到才出現
        const ok = rules.canWear(s, p, id);
        return card({ 'data-id': id, 'data-hat': id, 'aria-pressed': String(p.h === id), disabled: !ok }, art('icon-' + id), text, ok ? '' : n < need ? `${need} 張貼紙` : '長大就有');
      }));
    }
    shelf.scrollLeft = left; if (held) (shelf.querySelector(`[data-id="${held}"]`) || $('button', shelf))?.focus({ preventScroll: true });
  }
  function enter(what) { const from = mode; mode = what; picked = hold = ''; bubble.hidden = true; if (pal) { clearTimeout(pal.trip); pal.el.classList.remove('walking'); } show(); shelf.scrollLeft = 0; (what ? $('[data-tray-done]') : from === 'eggs' ? nest : from === 'dress' ? dress : fix).focus({ preventScroll: true }); }
  const choose = (id) => { picked = id; hold = ''; show(); };
  const land = (id) => { const { el } = things.get(id); el.focus({ preventScroll: true }); once(el, 'landed', 950); };
  const swap = (old, id) => { picked = id; hold = ''; act(rules.swap, old, id); land(id); };
  fix.addEventListener('click', () => enter('fix')); dress.addEventListener('click', () => enter('dress')); $('[data-tray-done]').addEventListener('click', () => enter(''));
  $('[data-turn]').addEventListener('click', () => { const { x, y } = things.get(picked); act(rules.place, picked, x, y, true); });
  $('[data-stow]').addEventListener('click', () => { const id = picked; act(rules.stow, id); (shelf.querySelector(`[data-take="${id}"]`) || $('[data-tray-done]')).focus({ preventScroll: true }); });
  nest.addEventListener('click', () => enter('eggs'));
  shelf.addEventListener('click', (e) => {
    const b = e.target.closest('button'), { take, ground, hat, egg } = b?.dataset || {};
    if (egg) look(egg);
    if (take && !rules.full(state())) { const [x, y] = rules.spot(state(), pal ? [[pal.x, pal.y]] : []); picked = take; act(rules.place, take, x, y); land(take); }
    else if (take && picked) swap(picked, take); // 擺滿了：跟選著的那樣換；還沒選就先記著，等牠點島上的
    else if (take) { hold = hold === take ? '' : take; show(); }
    if (ground) act(rules.ground, ground);
    if (hat != null) { act(rules.wear, pal.k, hat); happy(pal); if (hat) say(pal, pick(['好看嗎？', '我喜歡！', '剛剛好！'])); }
  });
  const onLand = (x, y) => ((x - 50) / 41) ** 2 + ((y - 44) / 38) ** 2 <= 1;
  const point = (e) => { const r = field.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]; };
  field.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-thing]'), one = mode === 'fix' && !hold && el && things.get(el.dataset.thing);
    if (!one || !e.isPrimary || e.button || drag) return;
    const [x, y] = point(e); drag = { one, dx: one.x - x, dy: one.y - y, id: e.pointerId }; el.setPointerCapture(e.pointerId); el.classList.add('lifted'); choose(el.dataset.thing);
  });
  field.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = point(e), [a, b] = rules.inside(x + drag.dx, y + drag.dy); at(drag.one, a, b); drag.one.el.style.width = THINGS[drag.one.id][2] * near(b) + '%'; });
  const drop = (e) => { if (!drag || e.pointerId !== drag.id) return; const { one } = drag; one.el.classList.remove('lifted'); drag = null; act(rules.place, one.id, one.x, one.y); };
  field.addEventListener('pointerup', drop); field.addEventListener('pointercancel', drop); field.addEventListener('dragstart', (e) => e.preventDefault());
  field.addEventListener('keydown', (e) => {
    const id = mode === 'fix' && e.target.closest('[data-thing]')?.dataset.thing, step = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (!id || !step) return;
    e.preventDefault(); picked = id; const { x, y } = things.get(id); act(rules.place, id, x + step[0], y + step[1]);
  });

  // ---- 摸 ----
  field.addEventListener('click', (e) => {
    const on = (name) => e.target.closest(`[data-${name}]`);
    if (on('rename-home')) return askHome();
    if (e.target.closest('.bubble')) return;
    if (on('egg')) return look(on('egg').dataset.egg);
    if (mode === 'fix') { // 點東西是選它，再點空的地方就搬過去，不一定要用拖的
      if (on('thing') && hold) return swap(on('thing').dataset.thing, hold);
      const [x, y] = point(e); if (on('thing') || !picked || !onLand(x, y)) return choose(on('thing')?.dataset.thing || '');
      act(rules.place, picked, x, y); return once(things.get(picked).el, 'landed', 950);
    }
    if (on('gift')) {
      if (!pal) return;
      const g = on('gift'), { opened: id, kept } = act(rules.unwrap, pal ? [[pal.x, pal.y]] : []).find((n) => n.opened) || {}; if (!id) return;
      const one = things.get(id), [x, y] = one ? [one.x, one.y] : [parseFloat(g.style.left), parseFloat(g.style.top)]; g.remove(); show(); confetti(x, y);
      if (one) { once(one.el, 'grown'); one.el.focus({ preventScroll: true }); } else pal.el.focus({ preventScroll: true });
      if (!pal.egg) happy(pal); if (kept || !pal.egg) say(pal, `是${THINGS[id][0]}！${kept ? '島上擺滿了，先收起來。' : ''}`, h('button', { type: 'button', 'data-go-fix': true }, '去佈置')); return;
    }
    if (on('go-fix')) return enter('fix');
    const one = pal;
    if (on('pal')) { mine('pet'); if (one.busy) return; clearTimeout(one.trip); one.el.classList.remove('walking'); if (one.egg) once(one.el, 'tapped'); else { happy(one, 'poked'); hearts(one); } return talk(one); }
    if (on('thing')) { const id = on('thing').dataset.thing, t = things.get(id); once(t.el, 'tapped'); if (!one || one.egg) return; if (nightly()) return say(one, THINGS[id][3]); return walk(one, t.x + (one.x < t.x ? -13 : 13), t.y + 3, () => say(one, THINGS[id][3])); }
    if (!one || one.egg) return;
    const [x, y] = point(e); if (!onLand(x, y)) return;
    if (ball) kick(x, y); else if (!nightly()) { bubble.hidden = true; walk(one, x, y); }
  });
  bubble.addEventListener('click', (e) => { if (e.target.closest('[data-go-fix]')) { e.stopPropagation(); enter('fix'); } });

  // ---- 看看蛋裡面是誰 ----
  const wait = (s) => Object.keys(PETS).filter((k) => !s.pets.some((p) => p.k === k && p.d[0])); // 還沒孵出來的
  let looked;
  function look(k) {
    const s = state(), egg = rules.eggOf(s), last = pet(s), img = $('[data-peek-art]'), ok = $('[data-peek-ok]'), pic = (src) => h('span', {}, h('img', { src: art(src), alt: '', width: 120, height: 136 }));
    looked = k; img.className = 'me p-' + k; draw(img, `${k}-big`); once(img, 'grown');
    $('[data-peek-name]').textContent = PETS[k]; $('[data-peek-say]').textContent = STORY[k];
    $('[data-peek-grows]').replaceChildren(...[['egg-' + k, '蛋'], [k + '-baby', '孵出來'], [k + '-big', '長大']].map(([src, text]) => h('li', {}, pic(src), h('small', {}, text))), h('li', {}, h('span', { class: 'secret', 'aria-hidden': 'true' }, h('b', {}, '?')), h('small', {}, '驚喜'))); // 當船長的樣子先不說
    ok.disabled = egg?.k === k; ok.textContent = ok.disabled ? '現在就是這顆蛋' : egg ? '換成這顆蛋' : '挑這顆蛋';
    $('[data-peek-note]').hidden = ok.disabled || !last?.d[0]; if (last?.d[0]) $('[data-peek-note]').textContent = `島上一次住一隻。${nameOf(last)}先回圖鑑，點一下就回來。`;
    if (!peek.open) peek.showModal();
  }
  const flip = (by) => { const all = wait(state()); look(all[(all.indexOf(looked) + by + all.length) % all.length]); };
  for (const b of $$('[data-peek-go]', peek)) b.addEventListener('click', () => flip(Number(b.dataset.peekGo)));
  peek.addEventListener('keydown', (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { e.preventDefault(); flip(by); } });
  $('[data-peek-art]').addEventListener('click', (e) => once(e.currentTarget, 'poked'));
  $('form', peek).addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'ok') return;
    mode = ''; picked = hold = ''; bubble.hidden = true; act(rules.adopt, looked, today()); show();
    peek.addEventListener('close', () => { once(pal.el, 'landed', 950); pal.el.focus({ preventScroll: true }); if (pal.egg) say(pal, '好暖。帶我去逛島吧。'); field.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); }, { once: true });
  });
  toss.addEventListener('click', () => { mine('pet'); kick(pal.x < 50 ? 58 + Math.random() * 26 : 16 + Math.random() * 26, 26 + Math.random() * 40); });
  eat.addEventListener('click', () => {
    if (!pal || pal.busy) return; // 正在孵出來就等一下
    const news = act(rules.feed, today()), one = pal; if (!news.some((n) => n.ate)) return;
    const bite = h('img', { class: 'bite', src: art('fish'), alt: '', width: 44, height: 25 }); one.el.append(bite); // 游到嘴邊
    setTimeout(() => bite.remove(), 600);
    if (!news.some((n) => n.grew)) { happy(one, 'yum'); say(one, pick(YUM, bubble.textContent)); }
    if (eat.disabled) one.el.focus({ preventScroll: true });
  });
  plaque.addEventListener('click', askHome); $('[data-rename]').addEventListener('click', askPet);

  // ---- 拍照 ----
  const camera = $('[data-shot]'), photo = $('[data-photo]'), save = $('[data-photo-save]'), share = $('[data-photo-share]');
  let file;
  camera.addEventListener('click', async () => {
    const s = state(), p = pet(s), now = new Date(), [y, m, d] = [now.getFullYear(), now.getMonth() + 1, now.getDate()], here = s.home.n || '我的島', name = pal.egg ? PETS[p.k] + '蛋' : nameOf(p);
    camera.disabled = true; bubble.hidden = true; clearTimeout(pal.trip); pal.el.classList.remove('walking'); if (!pal.egg && !nightly()) happy(pal);
    if (!still.matches) { const flash = h('i', { class: 'flash' }); $('.land').append(flash); setTimeout(() => flash.remove(), 600); }
    try {
      const card = await postcard({ p, pal: { x: pal.x, y: pal.y, egg: pal.egg, left: pal.el.classList.contains('left') }, things: s.home.put.map(([id, x, y, f]) => [id, x, y, f, THINGS[id][2] * near(y)]), ground: s.home.g, light: light(now), weather: weather(now), turn: moon(now).turn, words: [`${name}在${here}`, `${y} 年 ${m} 月 ${d} 日，${WEATHER[weather(now)]}`, [String(y), `${m}.${d}`]] });
      const blob = await new Promise((ok) => card.toBlob(ok, 'image/png')), text = `${name}在${here}`; if (save.href) URL.revokeObjectURL(save.href);
      file = new File([blob], `${here}-${y}-${m}-${d}.png`, { type: 'image/png' }); save.href = URL.createObjectURL(file); save.download = file.name;
      const img = $('[data-photo-card]'); img.src = card.toDataURL('image/png'); img.alt = `明信片：${text}`; share.hidden = !navigator.canShare?.({ files: [file] }); photo.showModal(); mine('photo');
    } catch { say(pal, '沒拍好，再拍一次看看。'); }
    camera.disabled = false; if (!photo.open) camera.focus({ preventScroll: true });
  });
  share.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => {})); // 沒選要傳給誰就關掉也沒關係

  // ---- 下面：去逛島、日記 ----
  function around(s) {
    const p = pet(s), name = p && stage(p) !== 'egg' ? nameOf(p) : '', open = ISLES.filter((i) => SITES.some((x) => !x.off && x.isle === i.slug)), more = open.filter((i) => rules.next(s, i.slug)), full = s.today >= DAILY && (s.found >= FINDS || !more.length);
    $('[data-trip-title]').textContent = name ? `帶${name}去逛島` : p ? '帶蛋去逛島' : '島上會有什麼？';
    $('[data-trip-say]').textContent = !p ? '挑一顆蛋，再去逛島。去哪座島，就撿到哪座島的東西。' : full ? '今天的小魚和禮物都拿到了。想逛還是可以逛，明天再來撿。' : s.found >= FINDS ? '今天的禮物拿到了，明天還有。再去看一個站，還有小魚。' : !more.length ? '去一個站看一分鐘再回來，就有小魚。島上的東西都收集到了！' : more.length < open.length ? `去一個站看一分鐘再回來，就有小魚。${more.map((i) => i.name).join('、')}島還有禮物。` : '去一個站看一分鐘再回來，就有小魚和禮物。';
    const got = (n, max, src, what) => h('span', { role: 'img', 'aria-label': `今天${what} ${n}/${max}` }, ...Array.from({ length: max }, (_, i) => h('img', { src: art(src), alt: '', width: 32, height: 28, class: i < n ? 'yes' : '' })));
    $('[data-today]').hidden = !p; $('[data-today]').replaceChildren(h('b', {}, '今天'), got(s.today, DAILY, 'fish', '小魚'), more.length || s.found ? got(s.found, FINDS, 'gift', '禮物') : '');
    for (const img of $$('[data-souvenir]')) { const got = !!s.have[img.dataset.souvenir] && !s.gifts.includes(img.dataset.souvenir); img.classList.toggle('got', got); }
    const lines = rules.diary(s), days = [...new Set(lines.map((x) => x.d))].slice(0, 10), who2 = (k) => nameOf(s.pets.find((x) => x.k === k));
    $('[data-diary]').hidden = !lines.some((x) => x.pet); $('[data-diary-title]').textContent = s.home.n ? `${s.home.n}的日記` : '島的日記';
    $('[data-diary-list]').replaceChildren(...days.map((d) => h('li', {}, h('time', { datetime: d }, d.slice(5).split('-').map(Number).join('/')), h('ul', {}, ...lines.filter((x) => x.d === d).map((x) => {
      const text = x.pet ? `${who2(x.pet)}${{ born: '從蛋裡出來了！', big: '長大了！', captain: '當船長了！' }[x.what]}` : x.isle ? `在${ISLES.find((i) => i.slug === x.isle).name}島撿到${THINGS[x.thing][0]}。` : `${THINGS[x.thing][0]}漂到島上。`;
      return h('li', {}, h('img', { src: art(x.pet ? `${x.pet}-${x.what === 'born' ? 'baby' : 'big'}` : 't-' + x.thing), alt: '', width: 40, height: 40 }), text);
    })))));
  }

  // ---- 圖鑑 ----
  function zoo(s) {
    const all = Object.keys(PETS), met = all.filter((k) => s.pets.some((p) => p.k === k && p.d[0])), held = document.activeElement?.dataset.call || document.activeElement?.dataset.peekAt;
    $('[data-zoo-title]').textContent = `小動物圖鑑 ${met.length}/${all.length}`;
    $('[data-zoo-say]').textContent = (s.pets.length > 1 ? '島上一次住一隻，點一下，就換牠來。' : '') + (met.length < all.length ? '灰色的還沒遇到，點一下先看看。' : '');
    $('[data-zoo]').replaceChildren(...all.map((k) => {
      const p = s.pets.find((x) => x.k === k), img = (src) => h('img', { src: art(src), alt: '', width: 120, height: 136, loading: 'lazy' });
      if (!p) return h('li', {}, h('button', { type: 'button', class: 'who', 'data-peek-at': k }, h('span', {}, img(`${k}-big`)), h('b', {}, PETS[k]), h('small', {}, '還沒遇到')));
      const here = { type: 'button', 'data-call': k, 'aria-pressed': String(pet(s) === p) };
      if (!p.d[0]) return h('li', {}, h('button', here, h('span', {}, img('egg-' + k)), h('b', {}, PETS[k]), h('small', {}, '還在蛋裡')));
      return h('li', {}, h('button', here, h('span', { class: 'p-' + k }, img(stage(p) === 'baby' ? `${k}-baby` : p.h ? `${k}-big-bare` : `${k}-big`), p.h && h('img', { class: 'hat', src: art('hat-' + p.h), alt: '', width: 120, height: 136 })), h('b', {}, nameOf(p)), h('small', {}, p.n ? PETS[k] : '\u00a0')));
    }));
    if (held) $(`[data-call="${held}"],[data-peek-at="${held}"]`)?.focus({ preventScroll: true });
  }
  $('[data-zoo]').addEventListener('click', (e) => {
    const see = e.target.closest('[data-peek-at]'), k = e.target.closest('[data-call]')?.dataset.call; if (see) return look(see.dataset.peekAt); if (!k) return;
    if (mode) enter(''); act(rules.call, k);
    field.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); pal.el.focus({ preventScroll: true }); if (pal.egg) once(pal.el, 'tapped'); else happy(pal); talk(pal);
  });

  onChange(show); show(); setTimeout(stroll, 1800);
  setTimeout(() => { if (pal && !pal.egg && !pal.busy && bubble.hidden && !nightly() && weather(new Date()) !== 'sun' && !document.querySelector('dialog[open]')) say(pal, BY_WEATHER[weather(new Date())][0]); }, 900); // 下雨、出彩虹，牠會先說
 setInterval(() => { if (air()) show(); }, 60e3);
  return { show, leave: () => { if (mode) enter(''); } };
}
