// Google Analytics，跟遊戲間、命書、國家公園共用同一個資源。只送造訪，不送搜尋的字和書籤。
import { internal } from './track.js';
const ID = 'G-Q4VS3P3T58';
/** 這些地方要先同意才能存 cookie；我們不跳同意視窗，所以一律當作不同意。 */
const ASK_FIRST = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');
function gtag() { window.dataLayer.push(arguments); } // 要的是 arguments，不能換成陣列
if (location.hostname === 'knowtopia.csiesheep.com' && !internal) {
  window.dataLayer = window.dataLayer || [];
  const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' });
  gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: ASK_FIRST });
  gtag('js', new Date());
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, page_location: location.origin + location.pathname });
  const load = () => { const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`; document.head.append(s); };
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
}
