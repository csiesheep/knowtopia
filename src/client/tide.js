// 大島和一排小島之間平滑地變。首頁和島的頁面，最上面多留一段（樣式 .rise::after，高 --rise）：捲到頂是兩排大島，往下捲過這一段，島跟著縮成一排；
// 標題和搜尋框黏在上面不動。所以變大變小就是捲動，跟著手指走。首頁停在頂端；島的頁面一打開就停在縮好的地方，往上滑才變大。
// 用小島的人、不要動畫的人、不支援 overflow:clip 的瀏覽器都沒有這一段，跟以前一樣。
import { fresh } from './again.js';
import { $, h } from './dom.js';
import { still } from './look.js';

const root = document.documentElement, LEAST = 40, NEAR = 160, FADE = 84, wide = matchMedia('(min-width:1001px)'); // 差不到 40 px 就不用變；離那一排 160 px 以內才先滑過去再換頁
const top = (y) => scrollTo({ top: y, behavior: 'instant' });
/** 左右滑會自己對齊的排法，先算好對齊的位置，換過去才不會再跳一下。stops：每座島對齊的位置。 */
const stopsOf = (row) => { const s = getComputedStyle(row); return s.scrollSnapType === 'none' ? [] : [...row.children].map((x) => x.offsetLeft - (parseFloat(s.scrollPaddingLeft) || 0)); };
const align = (x, stops, far) => { const at = Math.max(0, Math.min(far, x)); return stops.length ? Math.max(0, Math.min(far, stops.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a)))) : at; };
const middle = (row, x) => align(x.offsetLeft - (row.clientWidth - x.offsetWidth) / 2, stopsOf(row), row.scrollWidth - row.clientWidth);

/** 量大島比小島高多少，寫進樣式。回傳 0 就是不用變。 */
function fit() {
  const deck = $('.deck'), shore = $('.shore'), was = shore.classList.contains('grand');
  const tall = (open) => { shore.classList.toggle('grand', open); return deck.offsetHeight; };
  root.classList.remove('tidal');
  const low = tall(false), d = still.matches || !CSS.supports('overflow', 'clip') ? 0 : tall(true) - low;
  shore.classList.toggle('grand', was);
  if (d < LEAST) return 0;
  root.style.setProperty('--deck', low + 'px'); root.style.setProperty('--rise', d + 'px'); root.classList.add('tidal');
  return d;
}

/** 畫面出來之前（first.js）：亮著的島移到中間；島的頁面直接停在縮好的地方。上一頁、重新整理回來的，瀏覽器自己會回到原本的位置。 */
export function start() {
  const row = $('.shore .isles');
  if (!row) return;
  const d = fit(), lit = $('[aria-current]', row);
  if (lit) row.scrollLeft = middle(row, lit);
  if (!d) return;
  if (history.state?.tide) top(history.state.tide.big ? 0 : d); // 從 leave() 離開的那一頁按上一頁回來：先是離開時的大小
  else if (document.body.dataset.page === 'tag' && !location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    top(d); if (scrollY < d - 1) root.dataset.late = ''; // 頁面還沒長夠高，捲不動；等一下再停一次
  }
}

export default function tide() {
  const shore = $('.shore'), row = shore && $('.isles', shore);
  if (!row) return;
  const deck = $('.deck'), cruise = $('.cruise', shore), home = document.body.dataset.page === 'home', far = () => (getComputedStyle(row).overflowX === 'visible' ? 0 : row.scrollWidth - row.clientWidth);
  let d = root.classList.contains('tidal') ? parseFloat(root.style.getPropertyValue('--rise')) : 0, state = shore.classList.contains('grand') ? 'big' : 'small';
  let isles = [], left = { big: 0, small: row.scrollLeft }, last = scrollY, way = 1, timer, touching = false, gliding = 0, width = innerWidth, back = null, first = true;
  let looks = null, fleet = null, fading; // looks：大島和小島各在哪裡；fleet：每座島的「照片」，變大變小時代替真的島
  if (state === 'big') left = { big: row.scrollLeft, small: 0 };

  /** 一種大小的時候，每座島、島名、停在旁邊的小船各在哪裡。x 是還沒往左右滑的位置。 */
  function look(open) {
    shore.classList.toggle('grand', open);
    const at = (el) => { let x = 0, y = 0; for (let e = el; e && e !== deck; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; }, [rx, ry] = at(row);
    const all = [...row.children].map((el) => {
      const name = $('span', el), boat = $('.boat', el), s = boat && getComputedStyle(boat), px = (k) => parseFloat(s[k]), w = el.offsetWidth, tall = el.offsetHeight;
      return { el, x: rx + el.offsetLeft, y: ry + el.offsetTop, w, nx: name.offsetLeft, ny: name.offsetTop, font: parseFloat(getComputedStyle(name).fontSize),
        bx: boat && w - px('right') - px('width') / 2, by: boat && tall - px('bottom') - px('height') * 0.1, bw: boat && px('width') };
    });
    return { all, far: far(), mid: rx + row.clientWidth / 2, from: rx, till: rx + row.clientWidth, stops: stopsOf(row) };
  }
  /** 兩種樣子都量好放著。變的時候就不用重排，才不會頓一下。 */
  function measure() {
    const open = shore.classList.contains('grand'), slid = row.scrollLeft, big = look(true), small = look(false);
    shore.classList.toggle('grand', open); row.scrollLeft = slid;
    looks = { big, small };
  }
  /** 每座島拍一張照片（畫布）。變大變小時只搬照片：手機不用一直重畫那些圖，才會順。 */
  async function shoot() {
    if (!d) return;
    if (!looks) measure();
    const now = looks, sharp = Math.min(2, devicePixelRatio || 1);
    const ships = await Promise.all(now.big.all.map(async ({ el, x, y, w, nx, ny, font, bx, by, bw }) => {
      const img = new Image(), { src } = $(`[data-to="${el.dataset.isle}"] img`); img.src = src; await img.decode().catch(() => { img.src = fresh(src); return img.decode(); });
      const photo = h('canvas'); photo.width = Math.round(w * sharp); photo.height = Math.round(w * 0.75 * sharp); photo.getContext('2d').drawImage(img, 0, 0, photo.width, photo.height);
      const name = h('span', { class: 'd' }, el.textContent.trim()), foam = $('.wash', el).cloneNode(), boat = $('.boat', el)?.cloneNode(true), ship = h('i', { class: 'ship' }, photo, foam, name, boat);
      Object.assign(ship.style, { left: x + 'px', top: y + 'px', width: w + 'px' }); Object.assign(name.style, { left: nx + 'px', top: ny + 'px', fontSize: font + 'px' });
      if (boat) Object.assign(boat.style, { left: bx - bw / 2 + 'px', top: by - bw * 0.9 + 'px', width: bw + 'px', height: bw + 'px' });
      return { ship, photo, foam, name, boat };
    }));
    if (now !== looks || state === 'mid') return; // 拍到一半又變了，下次再拍
    $('.fleet', deck)?.remove();
    fleet = ships; deck.append(h('div', { class: 'fleet', 'aria-hidden': 'true' }, ...ships.map((x) => x.ship)));
  }
  /** 有空再拍。正在滑的時候不量（會把手指的滑動打斷），等停下來。 */
  const soon = window.requestIdleCallback || ((f) => setTimeout(f, 200)); let slid = 0, wait;
  const stock = () => { clearTimeout(wait); soon(() => { if (touching || performance.now() - slid < 300) wait = setTimeout(stock, 300); else if (state !== 'mid') shoot().catch(() => { fleet = null; }); }); };
  row.addEventListener('scroll', () => { slid = performance.now(); }, { passive: true });

  /** 開始變：左右滑過的話，另一種大小也滑到差不多的地方。照片還沒拍好，就直接搬真的島。 */
  function lift() {
    if (!looks) measure();
    const { big, small } = looks, now = row.scrollLeft, from = state, other = from === 'big' ? 'small' : 'big', most = { big: big.far, small: small.far };
    const lit = big.all.find(({ el }) => el.getAttribute('aria-current'));
    if (first && from === 'small' && lit) left = { big: align(lit.x + lit.w / 2 - big.mid, big.stops, big.far), small: now }; // 亮著的島，放大了也在中間
    else if (Math.abs(now - left[from]) > 2) { left[from] = now; left[other] = most[from] ? align(now / most[from] * most[other], looks[other].stops, most[other]) : 0; }
    first = false; state = 'mid'; clearTimeout(fading); deck.classList.remove('landing');
    // 那一排比螢幕窄的時候（電腦），縮好以後會在外面、在兩邊淡出處的島，剩多少看得到。跟 .many 的遮罩一樣寬
    const seen = ({ x, w }) => { const at = x + w / 2 - left.small, part = (n) => Math.max(0, Math.min(1, n / FADE)); return small.from < 1 ? 1 : Math.min(left.small > 4 ? part(at - small.from) : 1, left.small < small.far - 4 ? part(small.till - at) : 1); };
    isles = big.all.map((b, i) => ({ ...b, to: small.all[i], get stay() { return seen(this.to); }, real: b.el, name: $('span', b.el), boat: $('.boat', b.el), ...fleet?.[i], el: fleet ? fleet[i].ship : b.el }));
    if (fleet) board(); else shore.classList.add('grand', 'mid');
  }
  /** 選中的島有會動的小零件，藏著的時候停住（.away），不然每一格都要重排。 */
  let hushed; const hush = (el) => { hushed?.classList.toggle('away', false); hushed = el; el?.classList.toggle('away', true); };
  /** 照片上場：亮著的島和小船照現在的樣子；從頭到尾都在畫面外的不用搬。 */
  function board() {
    for (const x of isles) {
      const lit = x.real.hasAttribute('aria-current'), gone = (a, b) => (a < -60 && b < -60) || (a > innerWidth + 60 && b > innerWidth + 60);
      x.el.classList.toggle('flag', lit); x.el.hidden = gone(x.x + (x.x - left.big < 0 ? x.w : 0) - left.big, x.to.x + (x.to.x - left.small < 0 ? x.to.w : 0) - left.small);
    }
    const seen = isles.filter((x) => !x.el.hidden), sway = seen.map((x) => getComputedStyle($('.art', x.real)).transform); // 真的島正在晃，從晃到的地方接下去
    seen.forEach(({ photo }, i) => { photo.style.transition = 'none'; photo.style.transform = sway[i]; });
    requestAnimationFrame(() => { for (const { photo } of isles) if (photo) photo.style.transition = photo.style.transform = ''; });
    hush($('[aria-current]', row)); deck.classList.add('sailing');
  }
  /** 變到一半的樣子。q：0 是大島，1 是小島。用大島的排法縮小，才不會糊。 */
  function pose(q) {
    const mix = (a, b, t = q) => a + (b - a) * t, soon = 1 - (1 - q) ** 2, clear = Math.max(0, Math.min(1, Math.abs(1 - 2 * q) * 2 - 0.6)).toFixed(2), dim = row.classList.contains('picked'); // 先變小、左右分開，再併成一排
    for (const isle of isles) {
      const { el, real, photo, foam, name, boat, to, stay, ...b } = isle;
      if (el.hidden) continue;
      const k = mix(b.w, to.w, soon) / b.w, x = mix(b.x - left.big, to.x - left.small, soon) - b.x, y = mix(b.y, to.y) - b.y, lit = real.hasAttribute('aria-current');
      el.style.opacity = stay < 1 ? mix(1, stay, Math.min(1, q * 1.7)).toFixed(2) : '';
      el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(4)})`;
      name.style.transform = `translateY(${(mix(b.ny, to.ny, soon) / k - b.ny).toFixed(2)}px) scale(${(mix(1, to.font / b.font, soon) / k).toFixed(4)})`;
      if (!lit) name.style.opacity = clear; // 兩排併成一排時，島名會被下一排擋到，先淡掉
      if (photo) { photo.style.opacity = lit || !dim ? 1 : mix(1, 0.55).toFixed(2); foam.style.opacity = lit || !dim ? 1 : (1 - q).toFixed(2); }
      if (boat) { boat.style.translate = `${(mix(b.bx, to.bx, soon) / k - b.bx).toFixed(2)}px ${(mix(b.by, to.by, soon) / k - b.by).toFixed(2)}px`; boat.style.scale = (1 / k).toFixed(4); }
    }
    if (cruise) cruise.style.translate = `0 ${(shore.classList.contains('grand') ? -d * q : d * (1 - q)).toFixed(1)}px`;
    if (!fleet) shore.classList.toggle('bright', q < 0.5);
  }
  /** 變完了，換回真的島，可以左右滑。照片在上面淡掉，看不出換過。 */
  function land(size) {
    const sailed = deck.classList.contains('sailing');
    if (sailed) { pose(size === 'big' ? 0 : 1); hush(null); } else for (const { el, name, boat } of isles) { el.style.transform = el.style.opacity = name.style.transform = name.style.opacity = ''; if (boat) boat.style.translate = boat.style.scale = ''; }
    if (cruise) cruise.style.translate = '';
    isles = []; state = size;
    shore.classList.remove('mid'); shore.classList.toggle('grand', size === 'big'); shore.classList.toggle('bright', size === 'big');
    row.scrollLeft = left[size]; left[size] = row.scrollLeft;
    if (sailed) { deck.classList.replace('sailing', 'landing'); fading = setTimeout(() => { deck.classList.remove('landing'); if (!looks) stock(); }, 240); }
  }
  const busy = () => document.body.classList.contains('finding');
  function paint() {
    if (!d || busy()) return;
    const y = Math.max(0, Math.min(d, scrollY)), size = y < 1 ? 'big' : y > d - 1 ? 'small' : 'mid';
    if (size !== 'mid') { if (state !== size) { if (state !== 'mid') lift(); land(size); } return; }
    if (state !== 'mid') lift();
    pose(y / d);
  }

  /** 自己捲過去。手指一碰就停。 */
  function glide(to, ms = 420) {
    const from = scrollY, t0 = performance.now(), me = ++gliding;
    if (Math.abs(to - from) < 1) return Promise.resolve(true);
    return new Promise((done) => requestAnimationFrame(function step(t) {
      if (gliding !== me) { done(false); return; }
      const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
      top(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(step); else { gliding = 0; done(true); }
    }));
  }
  const stop = () => { if (gliding && !back) gliding = 0; };
  /** 停在半路就收好：往哪邊滑就到哪邊。手指還按著就不動；Android 一開始捲就說手指離開了，所以有 scrollend 就等它。 */
  function settle() {
    clearTimeout(timer);
    timer = setTimeout(() => { if (d && !touching && !gliding && !busy() && scrollY > 1 && scrollY < d - 1) glide(way > 0 ? (scrollY > d * 0.15 ? d : 0) : scrollY < d * 0.85 ? 0 : d, 280); }, 110);
  }
  const ends = 'onscrollend' in window;
  if (ends) addEventListener('scrollend', settle);
  addEventListener('scroll', () => { if (scrollY !== last) way = scrollY > last ? 1 : -1; last = scrollY; paint(); if (!ends) settle(); }, { passive: true });
  addEventListener('touchstart', () => { touching = true; stop(); }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) addEventListener(type, (e) => { touching = e.touches.length > 0; if (!ends) settle(); }, { passive: true });
  addEventListener('wheel', stop, { passive: true });

  /** 重新量。原本縮好的還是縮好，下面的內容不會跳。 */
  function refit() {
    looks = null;
    const y = scrollY, old = d, past = d && y >= d - 1;
    if (state === 'mid') land('small');
    d = fit(); width = innerWidth;
    if (!d) { shore.classList.toggle('grand', home); shore.classList.remove('bright'); state = home ? 'big' : 'small'; }
    if (old !== d && (past || (!old && !home))) top(y - old + d);
    fleet = null; $('.fleet', deck)?.remove(); stock();
    paint();
  }
  addEventListener('resize', () => { if (innerWidth !== width) refit(); });
  // 搜尋的時候島收起來，上面那一段也收起來（樣式），搜尋框留在原本的地方
  let hid = busy();
  new MutationObserver(() => { if (busy() === hid) return; hid = !hid; if (d) top(hid ? Math.max(0, last - d) : home ? 0 : d); }).observe(document.body, { attributeFilter: ['class'] });

  /** 島先變小、滑到中間、亮起來，再換到那一頁；那一頁打開就是這個樣子，看起來像沒有換頁。回首頁就是反過來，先變大。 */
  async function leave(slug, href) {
    const flat = !d || state === 'small', was = { y: scrollY, x: row.scrollLeft, lit: $('[aria-current]', row), kind: $('[aria-current]', row)?.getAttribute('aria-current'), picked: row.classList.contains('picked') };
    fetch(href).catch(() => {}); // 先拿，等一下換頁就快
    const to = slug && row.querySelector(`[data-isle="${slug}"]`);
    if (!flat && state !== 'mid') { lift(); pose(scrollY / d); }
    was.lit?.removeAttribute('aria-current');
    if (to) { to.setAttribute('aria-current', 'page'); row.classList.add('picked'); }
    if (fleet && state === 'mid') { for (const x of isles) x.el.classList.toggle('flag', x.real === to); hush(to); }
    document.body.classList.add('leaving');
    back = () => {
      back = null; gliding = 0; document.body.classList.remove('leaving');
      to?.removeAttribute('aria-current'); was.lit?.setAttribute('aria-current', was.kind); row.classList.toggle('picked', was.picked);
      if (!d) row.scrollLeft = was.x; else if (was.lit && state === 'small') row.scrollLeft = left.small = middle(row, was.lit);
      glide(was.y);
    };
    const x = flat && (to ? middle(row, to) : d ? null : 0), wait = typeof x === 'number' && new Promise((r) => { if (wide.matches && Math.abs(x - was.x) > 2) row.addEventListener('scrollend', r, { once: true }); setTimeout(r, wide.matches ? 420 : 260); }); // 電腦滑得比較遠，等它滑完
    if (wait) row.scrollTo({ left: x, behavior: 'smooth' });
    if (!to) left.big = 0;
    else if (flat) left.small = x;
    else { if (!looks) measure(); const s = isles.find((x) => x.real === to).to; left.small = align(s.x + s.w / 2 - looks.small.mid, looks.small.stops, looks.small.far); }
    await Promise.all([glide(to ? d : 0), wait]);
    if (d) { history.scrollRestoration = 'manual'; history.replaceState({ ...history.state, tide: { y: was.y, big: !to } }, ''); }
    location.href = href;
    setTimeout(() => back?.(), 6000); // 網路斷了，換不過去
  }
  /** 變到一半就點：看手指下面是哪一座島的照片（真的島藏在別的位置）。 */
  const under = (e) => isles.find(({ el }) => { const r = el.getBoundingClientRect(); return !el.hidden && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; })?.real;
  document.addEventListener('click', (e) => {
    const moving = state === 'mid' && fleet && e.detail && e.target.closest('.rise') && !e.target.closest('a:not([data-isle]),button,input,label');
    if (moving && !under(e)) { e.preventDefault(); return; }
    const a = !e.defaultPrevented && !e.button && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && (moving ? under(e) : e.target.closest('a[data-isle],a[data-to],a[href="/"]'));
    if (!a || busy()) return;
    if (back) { e.preventDefault(); return; }
    const slug = a.dataset.isle || a.dataset.to, same = slug ? $('[aria-current=page]', row)?.dataset.isle === slug : home;
    if (same) { e.preventDefault(); if (d) glide(slug ? d : 0); else top(0); return; } // 已經在這裡了
    if (d ? scrollY < d + NEAR : wide.matches && !still.matches && far() > 8 && scrollY < NEAR) { e.preventDefault(); leave(slug, a.href); }
  });

  // 按上一頁回來：島變回離開時的大小
  addEventListener('pageshow', (e) => {
    const was = history.state?.tide;
    if (was) { const { tide: _, ...rest } = history.state; history.replaceState(rest, ''); history.scrollRestoration = 'auto'; }
    if (e.persisted) { if (back) back(); refit(); } else if (was && d) glide(was.y);
  });
  if (d && 'late' in root.dataset) top(d);
  paint();
  const ready = () => { looks = null; stock(); }; // 字型和圖都好了再量、再拍
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready, { once: true });
}
