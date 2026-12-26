import { SITES, T2S } from 'virtual:data';
import { makeIndex, search } from '../shared/search.js';
import { $, $$, h } from './dom.js';
import { track } from './track.js';

export default function home() {
  const pairs = [...T2S], t2s = new Map();
  for (let i = 0; i < pairs.length; i += 2) t2s.set(pairs[i], pairs[i + 1]);
  const index = makeIndex(SITES.filter((s) => !s.off), t2s);
  const box = $('[data-cards]'), cards = new Map($$('.card', box).map((c) => [c.dataset.site, c])), order = [...cards.keys()];
  const input = $('#q'), note = $('[data-find-note]'), heading = $('[data-heading]'), count = $('[data-count]'), clear = $('[data-clear]'), empty = $('[data-empty]'), unfold = $('[data-unfold]');
  let folded = box.classList.contains('fold'), timer;
  const missed = new Set();

  function show() {
    const q = input.value.trim(), hits = q ? search(index, q) : order;
    for (const c of cards.values()) c.hidden = true;
    for (const id of hits) { const c = cards.get(id); c.hidden = false; box.append(c); }
    box.classList.toggle('fold', folded && !q);
    if (unfold) unfold.hidden = !folded || !!q;
    heading.textContent = q ? '搜尋結果' : '新上架';
    count.textContent = `${hits.length} 個站`;
    clear.hidden = !q; empty.hidden = hits.length > 0;
    note.replaceChildren(...(q ? [hits.length ? `找到 ${hits.length} 個站。` : '沒有符合的站。', hits.length ? h('a', { href: '#new' }, '看結果') : h('a', { href: '/recommend/' }, '推薦一個站')] : []));
    history.replaceState({ q }, ''); // 重新整理時還在。不寫進網址，Google Analytics 才不會收到
    clearTimeout(timer);
    if (q && !hits.length && !missed.has(q)) timer = setTimeout(() => { missed.add(q); track('miss', q); }, 1000);
  }
  // 注音、拼音輸入到一半不算
  input.addEventListener('input', (e) => { if (!e.isComposing) show(); });
  input.addEventListener('compositionend', show);
  $('.find').addEventListener('submit', (e) => { e.preventDefault(); show(); input.blur(); $('#new').scrollIntoView(); });
  clear.addEventListener('click', () => { input.value = ''; show(); input.focus(); });
  unfold?.addEventListener('click', () => { folded = false; show(); });
  for (const a of $$('.isles [data-isle]')) a.addEventListener('click', () => track('isle', a.dataset.isle));
  // 別人給的 ?q= 連結也能用，讀完就從網址拿掉
  const url = new URL(location.href), asked = url.searchParams.get('q');
  if (asked !== null) { url.searchParams.delete('q'); history.replaceState({ q: asked }, '', url); }
  if (history.state?.q) input.value = history.state.q;
  if (input.value) show(); // 上一頁回來時，瀏覽器會把字留著
}
