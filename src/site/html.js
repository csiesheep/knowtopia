// 頁面共用的骨架。所有文字都經過 esc()；樣式只用 class（網頁的安全規則不准行內樣式）。
import { BOOKMARK, esc } from '../shared/card.js';

export { esc };
export const ORIGIN = 'https://knowtopia.csiesheep.com';
export const NAME = '知識烏托邦';

const LENS = '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l5 5"/></svg>';
const WAVE = '<svg class="wave" aria-hidden="true" focusable="false" viewBox="0 0 1200 20" preserveAspectRatio="none"><path d="M0 4C120 14 260 14 400 6S700 -2 840 6S1080 14 1200 4V20H0Z" fill="#8fdbe8" opacity=".55"/><path d="M0 12C100 0 200 0 300 10S500 20 600 10S800 0 900 10S1100 20 1200 8V20H0Z" fill="#fff"/></svg>';

export const searchForm = `<form class="find" action="/" role="search"><label for="q" class="vh">找一個站</label>${LENS}<input id="q" name="q" type="search" placeholder="找站名、分類、作者" autocomplete="off" enterkeyhint="search" maxlength="60"></form>`;

/** a：建置時算好的檔名 { css, js, font, icon, touch, og … }。sea：藍色海面上、選單下面的內容。 */
export function layout(a, { page, title, desc, path, image, sea = '', body, noindex, head = '' }) {
  const url = ORIGIN + path, here = (p) => (p === path ? ' aria-current="page"' : '');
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
<div class="sea">
<header class="wrap top"><a class="brand d" href="/">${NAME}</a><nav aria-label="主選單"><a class="marks" href="/bookmarks/"${here('/bookmarks/')}>${BOOKMARK}<span class="long">書籤</span><span data-saved-count></span></a><a class="pill" href="/recommend/"${here('/recommend/')}>推薦<span class="more">一個站</span></a></nav></header>
${sea}${WAVE}
</div>
${body}
<footer class="foot"><div class="wrap">打開的都是作者自己的網站。書籤只存在你的裝置。</div></footer>
</body>
</html>
`;
}
