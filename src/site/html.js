// 頁面共用的骨架。所有文字都經過 esc()；樣式只用 class（網頁的安全規則不准行內樣式）。
import { BOOKMARK, esc } from '../shared/card.js';
import { ISLES, withTag } from '../shared/data.js';

export { esc };
export const ORIGIN = 'https://knowtopia.csiesheep.com';
export const NAME = '知識烏托邦';

const LENS = '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l5 5"/></svg>';
// 海：四層遠近不同的浪在後面，三層近浪和泡沫在最下面。樣式在 styles.css，會動的在 motion.css
const SWELLS = '<div class="swells" aria-hidden="true"><i></i><i></i><i></i><i></i></div>', WAVE = '<div class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';

export const searchForm = `<form class="find" action="/" role="search"><label for="q" class="vh">找一個站</label>${LENS}<input id="q" name="q" type="search" placeholder="找站名、分類、作者" autocomplete="off" enterkeyhint="search" maxlength="60"></form>`;

/** 有站的島，畫面上只出現這些。 */
export const isles = ISLES.filter((i) => withTag(i.name).length);
const icon = (d) => `<svg aria-hidden="true" focusable="false" width="26" height="26" viewBox="0 0 24 24" fill="currentColor">${d}</svg>`;
const HOUSE = icon('<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>'), PALM = icon('<path d="M2 17c4-3 16-3 20 0-3 4-17 4-20 0zM11 15c0-5-1-7-1-7s-4-1-6 1c2-4 5-4 7-3 0-2 2-4 5-3-2 0-3 2-3 3 3 0 5 2 5 5-1-2-4-3-5-3 0 0 1 3 0 7z"/>'), RIBBON = icon('<path d="M5 2h14v20l-7-5-7 5z"/>');
/** 每一頁下面固定的三個按鈕，和「換島」打開的抽屜。lit：現在在哪座島。電腦上只有「換島」，上面那排島捲走了才出現。 */
const dock = (a, here, lit) => `<nav class="dock" aria-label="換頁"><a href="/"${here('/')}>${HOUSE}首頁</a><button type="button" class="needs-js" data-open-reef aria-haspopup="dialog">${PALM}換島</button><a href="/my/"${here('/my/')}>${RIBBON}我的</a></nav>
<dialog class="reef" data-reef aria-labelledby="reef" tabindex="-1">
<div class="bar"><h2 id="reef">去哪座島？</h2><a href="/my/#isles">換順序</a><button type="button" data-shut-reef aria-label="關閉"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>
<div class="reefs" data-ordered>${isles.map((i) => `<a href="/tag/${i.slug}/" data-key="${i.slug}" data-to="${i.slug}"${lit.includes(i) ? ' aria-current="true"' : ''}><img src="${a.isles[i.slug]}" alt="" width="200" height="150" loading="lazy"><span class="d">${i.name}</span></a>`).join('')}</div>
</dialog>`;

/** 給搜尋引擎讀的資料（schema.org）。 */
const data = (graph) => `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
/** 首頁 › 島 › 站。steps：[[名字, 路徑]…]，不用寫首頁。 */
export const trail = (steps) => ({ '@type': 'BreadcrumbList', itemListElement: [[NAME, '/'], ...steps].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + path })) });
export const SITE = { '@type': 'WebSite', '@id': ORIGIN + '/#site', name: NAME, alternateName: 'Knowtopia', url: ORIGIN + '/', inLanguage: 'zh-Hant-TW' };

/** a：建置時算好的檔名 { css, js, font, icon, touch, og … } 和招牌字 logo。sea：藍色海面上、選單下面的內容。首頁的招牌字就是大標題。lit：現在在哪座島。
    .deck 是標題、搜尋和島；.rise 讓它黏在上面，島變大變小的時候不動（client/tide.js）。 */
export function layout(a, { page, title, desc, path, image, imageAlt, sea = '', body, noindex, head = '', ld, lit = [] }) {
  const url = ORIGIN + path, here = (p) => (p === path ? ' aria-current="page"' : ''), top = page === 'home' ? 'h1' : 'div';
  return `<!doctype html>
<html lang="zh-Hant-TW" class="look-big">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="max-image-preview:large">\n<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}${image || a.og}">
<meta property="og:image:width" content="${image ? 1280 : 1200}">
<meta property="og:image:height" content="${image ? 720 : 630}">
<meta property="og:image:alt" content="${esc(imageAlt || '知識烏托邦：海上的一群島，每座島是一個主題')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b679f">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="${a.icon}" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="${a.touch}">
<link rel="preload" href="${a.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a.css}">
<script src="${a.first}"></script>
<noscript><link rel="stylesheet" href="${a.noscript}"></noscript>
<script type="module" src="${a.js}"></script>${a.shared.map((x) => `<link rel="modulepreload" href="${x}">`).join('')}${ld ? data(ld) : ''}${head}
</head>
<body data-page="${page}">
<a class="skip" href="#main">跳到內容</a>
<div class="sea">${SWELLS}<div class="rise"><div class="deck">
<header class="wrap top"><${top} class="brand"><a href="/"><span class="vh">${NAME}</span>${a.logo}</a></${top}><nav aria-label="主選單"><a class="marks" href="/my/"${here('/my/')}>${BOOKMARK}我的<span class="count" data-saved-count></span></a></nav></header>
${sea}</div></div>${WAVE}
</div>
${body}
<footer class="foot"><div class="wrap">打開的都是作者自己的網站。書籤、看過的清單和小動物只存在你的裝置。<br>我們用 Google Analytics 算有多少人來、哪個站被點了幾次，不會送出搜尋的字、書籤和小動物的名字。</div></footer>
${dock(a, here, lit)}
</body>
</html>
`;
}
