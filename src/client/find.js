// 搜尋。首頁和每座島的頁面都有。打字時平常的內容收起來（樣式 .finding），結果直接接在搜尋框下面。
import { SITES, SLUGS, T2S } from 'virtual:data';
import { card } from '../shared/card.js';
import { makeIndex, search } from '../shared/search.js';
import { $, h } from './dom.js';
import { paint } from './save.js';
import { ask } from './play.js';
import { track } from './track.js';

export default function find() {
  const pairs = [...T2S], t2s = new Map();
  for (let i = 0; i < pairs.length; i += 2) t2s.set(pairs[i], pairs[i + 1]);
  const live = SITES.filter((s) => !s.off), index = makeIndex(live, t2s), byId = new Map(live.map((s) => [s.id, s]));
  const made = new Map(), missed = new Set();
  const input = $('#q'), found = $('[data-found]'), title = $('[data-found-title]'), none = $('[data-none]'), box = $('[data-found-cards]'), note = $('[data-found-note]');
  let timer;
  const node = (id) => {
    if (!made.has(id)) { const t = h('template'); t.innerHTML = card(byId.get(id), SLUGS, { eager: true }); made.set(id, t.content.firstElementChild); }
    return made.get(id);
  };
  function show() {
    const q = input.value.trim(), hits = q ? search(index, q) : [];
    document.body.classList.toggle('finding', !!q);
    if (q) document.body.classList.add('searched'); // 清掉搜尋時，島不用再浮出來一次
    found.hidden = !q; none.hidden = hits.length > 0;
    // 找不到的時候，拿最新的 3 個給人看
    const ids = hits.length ? hits : live.slice(0, 3).map((s) => s.id);
    box.replaceChildren(...(q ? ids.map(node) : []));
    paint(box);
    title.replaceChildren(...(hits.length ? [`找到 ${hits.length} 個站`] : ['沒有「', h('span', { class: 'typed' }, q), '」的站']));
    note.textContent = q ? title.textContent : '';
    history.replaceState({ q }, ''); // 重新整理時還在。不寫進網址，Google Analytics 才不會收到
    clearTimeout(timer);
    if (q) timer = setTimeout(() => { ask(q); if (!hits.length && !missed.has(q)) { missed.add(q); track('miss', q); } }, 1000);
  }
  // 注音、拼音輸入到一半不算
  input.addEventListener('input', (e) => { if (!e.isComposing) show(); });
  input.addEventListener('compositionend', show);
  $('.find').addEventListener('submit', (e) => { e.preventDefault(); show(); input.blur(); scrollTo(0, 0); });
  $('[data-clear]').addEventListener('click', () => { input.value = ''; show(); input.focus(); });
  // 別人給的 ?q= 連結也能用，讀完就從網址拿掉
  const url = new URL(location.href), asked = url.searchParams.get('q');
  if (asked !== null) { url.searchParams.delete('q'); history.replaceState({ q: asked }, '', url); }
  if (history.state?.q) input.value = history.state.q;
  if (input.value) show(); // 上一頁回來時，瀏覽器會把字留著
}
