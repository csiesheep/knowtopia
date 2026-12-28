// 大島和一排小島之間平滑地變。首頁和島的頁面，最上面多留一段（樣式 .rise::after，高 --rise）：捲到頂是兩排大島，往下捲過這一段，島跟著縮成一排；
// 標題和搜尋框黏在上面不動。所以變大變小就是捲動，跟著手指走。首頁停在頂端；島的頁面一打開就停在縮好的地方，往上滑才變大。
// 用小島的人、不要動畫的人、不支援 overflow:clip 的瀏覽器都沒有這一段，跟以前一樣。
import { still } from './look.js';

const root = document.documentElement, LEAST = 40, NEAR = 160; // 差不到 40 px 就不用變；離那一排 160 px 以內才先滑過去再換頁
const $ = (s, el = document) => el.querySelector(s), top = (y) => scrollTo({ top: y, behavior: 'instant' });
const middle = (row, x) => x.offsetLeft - (row.clientWidth - x.offsetWidth) / 2;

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
  if (state === 'big') left = { big: row.scrollLeft, small: 0 };

  /** 一種大小的時候，每座島、島名、停在旁邊的小船各在哪裡。x 是還沒往左右滑的位置。 */
  function look(open) {
    shore.classList.toggle('grand', open);
    const base = deck.getBoundingClientRect(), r = row.getBoundingClientRect(), slid = row.scrollLeft;
    const all = [...row.children].map((el) => {
      const b = el.getBoundingClientRect(), name = $('span', el), n = name.getBoundingClientRect(), boat = $('.boat', el), s = boat && getComputedStyle(boat), px = (k) => parseFloat(s[k]);
      return { el, name, boat, x: b.left - base.left + slid, y: b.top - base.top, w: b.width, ny: n.top - b.top, font: parseFloat(getComputedStyle(name).fontSize),
        bx: boat && b.width - px('right') - px('width') / 2, by: boat && b.height - px('bottom') - px('height') * 0.1 };
    });
    return { all, far: far(), mid: r.left - base.left + row.clientWidth / 2 };
  }
  /** 開始變：量好頭尾兩種樣子。左右滑過的話，另一種大小也滑到差不多的地方。 */
  function lift() {
    const now = row.scrollLeft, from = state, other = from === 'big' ? 'small' : 'big', big = look(true), small = look(false), most = { big: big.far, small: small.far };
    const lit = big.all.find(({ el }) => el.getAttribute('aria-current'));
    if (first && from === 'small' && lit) left = { big: Math.max(0, Math.min(big.far, lit.x + lit.w / 2 - big.mid)), small: now }; // 亮著的島，放大了也在中間
    else if (Math.abs(now - left[from]) > 2) { left[from] = now; left[other] = most[from] ? now / most[from] * most[other] : 0; }
    first = false;
    isles = big.all.map((b, i) => ({ ...b, to: small.all[i] })); isles.small = small;
    state = 'mid'; shore.classList.add('grand', 'mid');
  }
  /** 變到一半的樣子。q：0 是大島，1 是小島。用大島的排法縮小，才不會糊。 */
  function pose(q) {
    const mix = (a, b, t = q) => a + (b - a) * t, soon = 1 - (1 - q) ** 2, clear = Math.max(0, Math.min(1, Math.abs(1 - 2 * q) * 2 - 0.6)).toFixed(2); // 先變小、左右分開，再併成一排
    for (const { el, name, boat, to, ...b } of isles) {
      const k = mix(b.w, to.w, soon) / b.w, x = mix(b.x - left.big, to.x - left.small, soon) - b.x, y = mix(b.y, to.y) - b.y;
      el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(4)})`;
      name.style.transform = `translateY(${(mix(b.ny, to.ny, soon) / k - b.ny).toFixed(2)}px) scale(${(mix(1, to.font / b.font, soon) / k).toFixed(4)})`;
      if (!el.hasAttribute('aria-current')) name.style.opacity = clear; // 兩排併成一排時，島名會被下一排擋到，先淡掉
      if (boat) { boat.style.translate = `${(mix(b.bx, to.bx, soon) / k - b.bx).toFixed(2)}px ${(mix(b.by, to.by, soon) / k - b.by).toFixed(2)}px`; boat.style.scale = (1 / k).toFixed(4); }
    }
    if (cruise) cruise.style.translate = `0 ${(-d * q).toFixed(1)}px`;
    shore.classList.toggle('bright', q < 0.5);
  }
  /** 變完了，換回平常的排法，可以左右滑。 */
  function land(size) {
    for (const { el, name, boat } of isles) { el.style.transform = name.style.transform = name.style.opacity = ''; if (boat) boat.style.translate = boat.style.scale = ''; }
    if (cruise) cruise.style.translate = '';
    isles = []; state = size;
    shore.classList.remove('mid'); shore.classList.toggle('grand', size === 'big'); shore.classList.toggle('bright', size === 'big');
    row.scrollLeft = left[size]; left[size] = row.scrollLeft;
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
    const y = scrollY, old = d, past = d && y >= d - 1;
    if (state === 'mid') land('small');
    d = fit(); width = innerWidth;
    if (!d) { shore.classList.toggle('grand', home); shore.classList.remove('bright'); state = home ? 'big' : 'small'; }
    if (old !== d && (past || (!old && !home))) top(y - old + d);
    paint();
  }
  addEventListener('resize', () => { if (innerWidth !== width) refit(); });
  // 搜尋的時候島收起來，上面那一段也收起來（樣式），搜尋框留在原本的地方
  let hid = busy();
  new MutationObserver(() => { if (busy() === hid) return; hid = !hid; if (d) top(hid ? Math.max(0, last - d) : home ? 0 : d); }).observe(document.body, { attributeFilter: ['class'] });

  /** 島先變小、滑到中間、亮起來，再換到那一頁；那一頁打開就是這個樣子，看起來像沒有換頁。回首頁就是反過來，先變大。 */
  async function leave(slug, href) {
    const was = { y: scrollY, lit: $('[aria-current]', row), kind: $('[aria-current]', row)?.getAttribute('aria-current'), picked: row.classList.contains('picked') };
    fetch(href).catch(() => {}); // 先拿，等一下換頁就快
    const to = slug && row.querySelector(`[data-isle="${slug}"]`);
    if (state !== 'small') { if (state !== 'mid') { lift(); pose(scrollY / d); } }
    was.lit?.removeAttribute('aria-current');
    if (to) { to.setAttribute('aria-current', 'page'); row.classList.add('picked'); }
    document.body.classList.add('leaving');
    back = () => {
      back = null; gliding = 0; document.body.classList.remove('leaving');
      to?.removeAttribute('aria-current'); was.lit?.setAttribute('aria-current', was.kind); row.classList.toggle('picked', was.picked);
      if (was.lit && state === 'small') row.scrollLeft = left.small = middle(row, was.lit);
      glide(was.y);
    };
    if (!to) left.big = 0;
    else if (state === 'small') row.scrollTo({ left: middle(row, to), behavior: 'smooth' });
    else { const s = isles.find((x) => x.el === to).to; left.small = Math.max(0, Math.min(isles.small.far, s.x + s.w / 2 - isles.small.mid)); }
    const wait = to && state === 'small' ? new Promise((r) => setTimeout(r, 260)) : 0;
    await Promise.all([glide(to ? d : 0), wait]);
    if (d) { history.scrollRestoration = 'manual'; history.replaceState({ ...history.state, tide: { y: was.y, big: !to } }, ''); }
    location.href = href;
    setTimeout(() => back?.(), 6000); // 網路斷了，換不過去
  }
  document.addEventListener('click', (e) => {
    const a = !e.defaultPrevented && !e.button && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && e.target.closest('a[data-isle],a[data-to],a[href="/"]');
    if (!a || busy()) return;
    if (back) { e.preventDefault(); return; }
    const slug = a.dataset.isle || a.dataset.to, same = slug ? $('[aria-current=page]', row)?.dataset.isle === slug : home;
    if (same) { e.preventDefault(); if (d) glide(slug ? d : 0); else top(0); return; } // 已經在這裡了
    if (d && scrollY < d + NEAR) { e.preventDefault(); leave(slug, a.href); }
  });

  // 按上一頁回來：島變回離開時的大小
  addEventListener('pageshow', (e) => {
    const was = history.state?.tide;
    if (was) { const { tide: _, ...rest } = history.state; history.replaceState(rest, ''); history.scrollRestoration = 'auto'; }
    if (e.persisted) { if (back) back(); refit(); } else if (was && d) glide(was.y);
  });
  if (d && 'late' in root.dataset) top(d);
  paint();
}
