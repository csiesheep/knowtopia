// 站的卡片和一列一列的短版。建置時產生頁面、瀏覽器列出搜尋結果和書籤，都用這一份。
// s 是整理過的站（build.mjs 的 view）；slugs：標籤名稱 → 網址用的代號。
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const BOOKMARK = '<svg aria-hidden="true" focusable="false" class="mark" width="22" height="22" viewBox="0 0 22 22"><path d="M5 3H17V19L11 14.5L5 19Z"/></svg>';
export const OUT = '<svg aria-hidden="true" focusable="false" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2.5H11.5V10M11 3L2.5 11.5"/></svg>';

/** 直接到作者的網站。data-out 會記一次「點出去」。 */
export const openLink = (s) => `<a class="open" href="${esc(s.url)}" target="_blank" rel="noopener" data-out="${s.id}" aria-label="打開「${esc(s.name)}」，開新分頁">打開${OUT}</a>`;

export const card = (s, slugs, { eager = false, level = 3 } = {}) => `<article class="card i-${s.isle}" data-site="${s.id}">
<picture><source media="(max-width:700px)" srcset="${s.tall}" width="432" height="540"><img src="${s.wide}" alt="" width="960" height="600"${eager ? '' : ' loading="lazy"'} decoding="async"></picture>
<div class="card-text">
<div class="card-top"><h${level}><a class="card-link" href="/site/${s.id}/">${esc(s.name)}</a></h${level}><button type="button" class="save" data-save="${s.id}" aria-pressed="false" aria-label="加書籤：${esc(s.name)}">${BOOKMARK}</button></div>
<p>${esc(s.line)}</p>
<div class="card-foot">${s.tags.map((t) => `<a class="tag t-${s.isle}" href="/tag/${slugs[t]}/"><span>${esc(t)}</span></a>`).join('')}${openLink(s)}</div>
</div>
</article>`;

/** 封面、站名、標籤、「打開」排成一列。more：放在最後面的東西；note：標籤旁邊的字。 */
export const row = (s, { level = 3, more = '', note = '' } = {}) => `<li class="row-site">
${s.off ? '<span class="gone"></span>' : `<img src="${s.tall}" alt="" width="60" height="75" loading="lazy" decoding="async">`}
<div><h${level}>${s.off ? esc(s.name) : `<a href="/site/${s.id}/">${esc(s.name)}</a>`}</h${level}><p>${s.off ? '已下架' : `<span class="tag t-${s.isle}"><span>${esc(s.tags[0])}</span></span>`}${note ? `<span class="dim">${esc(note)}</span>` : ''}</p></div>
${s.off ? '' : openLink(s)}${more}
</li>`;
