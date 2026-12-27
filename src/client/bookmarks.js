import { SITES } from 'virtual:data';
import { BOOKMARK, esc, row } from '../shared/card.js';
import { merge, readImport, toCode, toFile } from '../shared/saved.js';
import { normUrl } from '../shared/url.js';
import { $, $$, h } from './dom.js';
import * as store from './store.js';
import { inApp } from './track.js';

const all = new Map(SITES.map((s) => [s.id, s])), live = SITES.filter((s) => !s.off);
const byId = new Map(live.map((s) => [s.id, s])), byUrl = new Map(live.flatMap((s) => [s.url, ...(s.oldUrls || [])].map((u) => [normUrl(u), s])));
const MAX = 2 * 1024 * 1024;

export default function bookmarks() {
  const list = $('[data-list]'), empty = $('[data-empty]'), exported = $('[data-exported]'), code = $('[data-code]'), codeBox = $('[data-code-box]');
  const asking = $('[data-asking]'), done = $('[data-done]'), said = $('[data-import-said]'), bar = $('[data-undo-bar]'), gone = $('[data-undo-said]');
  let fresh = [], back = null;
  const out = () => store.ids().map((id) => byId.get(id)).filter(Boolean);
  const dropButton = (s) => `<button type="button" class="save" aria-pressed="true" data-drop="${s.id}" aria-label="移除書籤：${esc(s.name)}">${BOOKMARK}</button>`;

  function show() {
    const sites = store.ids().map((id) => all.get(id)), n = out().length;
    list.innerHTML = sites.map((s) => row(s, { level: 2, note: fresh.includes(s.id) ? '剛加進來' : '', more: dropButton(s) })).join('');
    empty.hidden = sites.length > 0;
    exported.textContent = n ? `會匯出 ${n} 個站` : '還沒有書籤可以匯出';
    $('[data-file]').disabled = $('[data-copy]').disabled = !n;
    codeBox.hidden = true;
  }
  const drops = () => $$('[data-drop]', list);
  list.addEventListener('click', (e) => {
    const id = e.target.closest('[data-drop]')?.dataset.drop;
    if (!id) return;
    const i = drops().findIndex((b) => b.dataset.drop === id), undo = store.drop(id), left = drops();
    back = () => { undo(); drops().find((b) => b.dataset.drop === id)?.focus(); };
    const words = `已移除「${all.get(id).name}」`;
    bar.hidden = false; $('[data-undo-name]').textContent = words; gone.textContent = `${words}，可以按「復原」`;
    (left[Math.min(i, left.length - 1)] || $('[data-undo-drop]')).focus();
  });
  $('[data-undo-drop]').addEventListener('click', () => { bar.hidden = true; gone.textContent = ''; back(); });
  // 匯出、匯入：按了才展開，一次只開一個
  const doors = $$('[data-open]');
  for (const door of doors) {
    door.addEventListener('click', () => {
      for (const d of doors) {
        const open = d === door && d.getAttribute('aria-expanded') === 'false';
        d.setAttribute('aria-expanded', String(open)); $('#' + d.dataset.open).hidden = !open;
      }
    });
  }
  store.onChange(show); show();
  if (inApp) { const hint = $('[data-inapp]'); hint.hidden = false; hint.textContent = `你正在 ${inApp} 裡面看。這裡的書籤不會出現在 Safari 或 Chrome，換過去之前，先到「設定」按「匯出」複製代碼。`; }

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
    try { await navigator.clipboard.writeText(code.value); exported.textContent = '已複製。到另一台裝置，在「我的」的「設定」貼上。'; } catch { code.focus(); code.select(); exported.textContent = '這裡不能自動複製。代碼已經選好，按住它選「拷貝」。'; }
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
  const close = () => { asking.hidden = false; done.hidden = true; $('#code').value = ''; };
  $('[data-ok]').addEventListener('click', () => { close(); location.hash = '#marks'; });
  $('[data-undo]').addEventListener('click', () => { const gone = fresh; fresh = []; store.remove(gone); close(); pick.focus(); });
}
