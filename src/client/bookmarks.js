import { SITES } from 'virtual:data';
import { merge, readImport, toCode, toFile } from '../shared/saved.js';
import { normUrl } from '../shared/url.js';
import { $, h } from './dom.js';
import * as store from './store.js';
import { inApp } from './track.js';

const all = new Map(SITES.map((s) => [s.id, s])), live = SITES.filter((s) => !s.off);
const byId = new Map(live.map((s) => [s.id, s])), byUrl = new Map(live.flatMap((s) => [s.url, ...(s.oldUrls || [])].map((u) => [normUrl(u), s])));
const MAX = 2 * 1024 * 1024;

export default function bookmarks() {
  const list = $('[data-list]'), total = $('[data-total]'), exported = $('[data-exported]'), code = $('[data-code]'), codeBox = $('[data-code-box]');
  const asking = $('[data-asking]'), done = $('[data-done]'), said = $('[data-import-said]');
  let fresh = [];
  const out = () => store.ids().map((id) => byId.get(id)).filter(Boolean);

  function row(s, i) {
    const remove = h('button', { type: 'button', class: 'save', 'aria-pressed': 'true', 'aria-label': `移除書籤：${s.name}` });
    remove.innerHTML = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22"><path d="M5 3H17V19L11 14.5L5 19Z"/></svg>';
    remove.addEventListener('click', () => { store.toggle(s.id); const left = list.querySelectorAll('button'); (left[Math.min(i, left.length - 1)] || $('h1')).focus?.(); });
    return h('li', {}, s.shot && !s.off ? h('img', { src: s.shot, alt: '', width: 84, height: 64, loading: 'lazy' }) : h('span', { class: 'gone' }),
      h('div', {}, s.off ? h('b', {}, s.name) : h('a', { href: `/site/${s.id}/` }, s.name), h('small', {}, s.off ? '已下架' : s.tags.join('、') + (fresh.includes(s.id) ? '・剛加進來' : ''))), remove);
  }
  function show() {
    const sites = store.ids().map((id) => all.get(id)), n = out().length;
    list.replaceChildren(...sites.map(row));
    total.replaceChildren(...(sites.length ? [`${sites.length} 個站，只存在這台裝置`] : ['還沒有書籤。在站的卡片上按書籤圖示，就會出現在這裡。 ', h('a', { href: '/' }, '去逛逛')]));
    exported.textContent = n ? `會匯出 ${n} 個站` : '還沒有書籤可以匯出';
    $('[data-file]').disabled = $('[data-copy]').disabled = !n;
    codeBox.hidden = true;
  }
  store.onChange(show); show();
  if (inApp) { const hint = $('[data-inapp]'); hint.hidden = false; hint.textContent = `你正在 ${inApp} 裡面看。這裡的書籤不會出現在 Safari 或 Chrome，換過去之前先按「複製代碼」。`; }

  $('[data-file]').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([toFile(out())], { type: 'text/html;charset=utf-8' }));
    const a = h('a', { href: url, download: 'knowtopia-bookmarks.html' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    exported.textContent = `存了 ${out().length} 個站。沒看到檔案的話，改用「複製代碼」。`;
  });
  $('[data-copy]').addEventListener('click', async () => {
    code.value = toCode(out().map((s) => s.id));
    codeBox.hidden = false;
    try { await navigator.clipboard.writeText(code.value); exported.textContent = '已複製。到另一台裝置的書籤頁貼上。'; } catch { code.focus(); code.select(); exported.textContent = '這裡不能自動複製。代碼已經選好，按住它選「拷貝」。'; }
  });

  async function take(text) {
    const parsed = readImport(text);
    if (!parsed) { said.textContent = '看不懂這個內容。請選從這裡匯出的檔案、瀏覽器匯出的書籤檔，或貼上 KT1: 開頭的代碼。'; return; }
    await Promise.race([store.ready, new Promise((ok) => setTimeout(ok, 2000))]); // 備份補回來之後再比，「原本就有」才會對
    const r = merge(store.ids(), parsed, byId, byUrl);
    said.textContent = '';
    fresh = r.added;
    if (r.added.length) store.add(r.added);
    $('[data-added]').textContent = r.added.length ? `加進 ${r.added.length} 個站` : '沒有新的站';
    $('[data-detail]').replaceChildren(...[r.had && `${r.had} 個原本就有，沒有重複加`, r.unknown && `${r.unknown.toLocaleString()} 個這裡沒有收錄，跳過了`].filter(Boolean).map((t) => h('li', {}, t)));
    $('[data-undo]').hidden = !r.added.length;
    asking.hidden = true; done.hidden = false; $('[data-added]').focus();
  }
  const pick = $('[data-pick]');
  pick.addEventListener('change', async () => {
    const file = pick.files[0];
    if (!file) return;
    if (file.size > MAX) said.textContent = '檔案太大了，上限是 2 MB。';
    else await take(await file.text().catch(() => ''));
    pick.value = ''; // 同一個檔案可以再選一次
  });
  $('[data-paste]').addEventListener('submit', (e) => { e.preventDefault(); take($('#code').value); });
  const close = () => { fresh = []; asking.hidden = false; done.hidden = true; $('#code').value = ''; show(); pick.focus(); };
  $('[data-ok]').addEventListener('click', close);
  $('[data-undo]').addEventListener('click', () => { store.remove(fresh); close(); });
}
