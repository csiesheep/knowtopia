// 頁面共用的骨架。所有文字都經過 esc()；樣式只用 class（網頁的安全規則不准行內樣式）。
export const ORIGIN = 'https://knowtopia.csiesheep.com';
export const NAME = '知識烏托邦';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const BOOKMARK = '<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 22 22"><path d="M5 3H17V19L11 14.5L5 19Z"/></svg>';
const LENS = '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l5 5"/></svg>';

export const searchForm = (hint = '') => `<form class="find" action="/" role="search">
<label for="q">找一個站</label>
<div class="find-box"><input id="q" name="q" type="search" placeholder="名稱、標籤、作者" autocomplete="off" enterkeyhint="search"><button type="submit" aria-label="搜尋">${LENS}</button></div>${hint}
</form>`;

/** a：建置時算好的檔名 { css, js, font, icon, touch, og }。 */
export function layout(a, { page, title, desc, path, image, body, noindex, head = '', bare = false }) {
  const url = ORIGIN + path;
  const link = (href, text) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${text}</a>`;
  const nav = page === 'home'
    ? `<a href="#new">新上架</a><a href="/bookmarks/">書籤 <span data-saved-count></span></a><a class="pill" href="/recommend/">推薦一個站</a>`
    : link('/bookmarks/', '書籤') + link('/recommend/', '推薦');
  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}${image || a.og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b679f">
<link rel="icon" href="${a.icon}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${a.touch}">
<link rel="preload" href="${a.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a.css}">
<noscript><link rel="stylesheet" href="${a.noscript}"></noscript>
<script type="module" src="${a.js}"></script>${head}
</head>
<body data-page="${page}">
<a class="skip" href="#main">跳到內容</a>
<header class="sea top${page === 'home' ? ' top-home' : ''}"><div class="wrap">
<a class="brand d" href="/">${NAME}</a>
<nav aria-label="主選單">${nav}</nav>
</div></header>
${body}
${bare ? '' : `<footer class="foot"><div class="wrap"><span>${NAME}</span><span>連結都直接到作者的網站</span><span class="end">書籤只存在你的裝置</span></div></footer>`}
</body>
</html>
`;
}
