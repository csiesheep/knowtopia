// Google Analytics，跟遊戲間、命書、國家公園共用同一個資源。送造訪、打開了哪個站、有人推薦了站。
// 不送搜尋的字、書籤、小動物和島的名字。頁尾寫著我們用它。
import { internal } from './track.js';
const ID = 'G-Q4VS3P3T58';
/** 網址後面只留 utm_…（分享時標的來源），其他都不送。 */
const here = () => { const keep = [...new URLSearchParams(location.search)].filter(([k]) => /^utm_[a-z]+$/.test(k)); return location.origin + location.pathname + (keep.length ? '?' + new URLSearchParams(keep) : ''); };
/** 這些地方要先同意才能存 cookie；我們不跳同意視窗，所以一律當作不同意。 */
const ASK_FIRST = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
function gtag() { window.dataLayer.push(arguments); } // 要的是 arguments，不能換成陣列
if (location.hostname === 'knowtopia.csiesheep.com' && !internal) {
  window.dataLayer = window.dataLayer || [];
  const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' });
  gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: ASK_FIRST });
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: here() });
  const load = () => { const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`; document.head.append(s); };
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
}
/** 自己測試時、不是正式網址時，什麼都不送。 */
export const tell = (name, more = {}) => { if (window.dataLayer) gtag('event', name, more); };
