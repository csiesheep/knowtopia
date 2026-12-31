// 每一頁的內容。a 是建置時算好的檔名與插圖；a.view(s) 是整理過、卡片用的站。
import { ISLES, SUBS, TAGS, elsewhere, isleOf, live, nextSites, startUrl, withTag } from '../shared/data.js';
import { BOOKMARK, OUT, card, row } from '../shared/card.js';
import { STICKERS, THINGS, isleSticker } from '../shared/play.js';
import { COMMENT_MAX, WHYS } from '../shared/words.js';
import { NAME, ORIGIN, SITE, esc, isles, layout, searchForm, trail } from './html.js';

export const FOLD = 12; // 新上架先顯示幾個
const FILTER_MIN = 4;   // 站少於這個數，標籤頁不顯示篩選
const ONE_ROW = 5;      // 島超過這個數，放不下的左右滑
const WIDE_ROW = 8;     // 島超過這個數，大島多排一欄
const PACKED = 12;      // 島超過這個數，大島一排 5 座、排三排（到 15 座剛好；再多就要重排）

const subsIn = (isle) => SUBS.filter((t) => live.some((s) => s.tags[0] === isle.name && s.tags.includes(t.name)));
/** 一座島：下面是散開的水波和過來的浪，上面是沖上沙灘的水和水花。 */
const shoal = (a, name, cls) => cls.map((x) => `<img class="shoal ${x}" src="${a.play(`${name}-${x}`)}" alt="" draggable="false">`).join('');
const afloat = (a, slug) => shoal(a, 'surf', ['ring', 'breaker']) + a.art[slug] + shoal(a, 'surf', ['wash', 'splash']);
const cards = (a, list, { level = 3, first = 0, attrs = '', cls = '' } = {}) => `<div class="cards${cls}"${attrs}>\n${list.map((s, i) => card(a.view(s), a.slugs, { level, eager: i < first })).join('\n')}\n</div>`;

const ROUTE = '<svg class="route" aria-hidden="true" focusable="false" viewBox="0 0 1160 56" preserveAspectRatio="none"><path d="M0 30C90 0 130 6 190 14S330 52 390 40S520 4 580 14S720 52 780 40S900 6 970 14S1070 44 1112 34" fill="none" stroke="#8fdbe8" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 10"/></svg>';
const BOAT = '<svg class="boat" aria-hidden="true" focusable="false" viewBox="0 0 44 44"><path d="M20 0V28H2Z" fill="#fff"/><path d="M24 6V28H38Z" fill="#ffcf3f"/><path d="M0 32H44L36 44H9Z" fill="#c9312a"/></svg>';
/** 首頁和島的頁面共用的上半部：標題、搜尋、一排島。lit：亮著的島；沒有就是首頁，全部一樣亮，排成大島（.grand）。
    島直接畫在頁面裡，選中的時候零件才動得起來。小船在首頁來回開，選了島就停在那座島旁邊。
    a.first 是很小的一支程式，趁畫面還沒出來先照這個人排過的順序排好。 */
const shore = (a, lit = [], now = 'page') => `<div class="wrap hero"><div class="motto"><p class="slogan d">${SLOGAN}</p></div>${searchForm}</div>
<nav class="wrap shore${lit.length ? '' : ' grand bright'}" aria-label="分類" data-browse>${lit.length ? '' : `${ROUTE}<div class="cruise"><div class="tide">${BOAT}</div></div>`}<div class="isles${lit.length ? ' picked' : ''}${isles.length > ONE_ROW ? ` many${isles.length > PACKED ? ' packed' : isles.length > WIDE_ROW ? ' fuller' : ''}` : ''}" data-ordered>
${isles.map((i) => `<a class="isle" href="/tag/${i.slug}/" data-isle="${i.slug}"${lit.includes(i) ? ` aria-current="${now}"` : ''}>${afloat(a, i.slug)}<span class="d">${i.name}</span>${i === lit[0] ? BOAT : ''}</a>`).join('\n')}
</div><script src="${a.first}"></script>${isles.length > ONE_ROW ? SLIDES : ''}</nav>
`;
const ARROW = (d) => `<svg aria-hidden="true" focusable="false" width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
/** 小島放不下的時候，兩邊的箭頭。瀏覽器程式看需不需要才拿出來。 */
const SLIDES = [['back', '左', 'M9 2L3 8l6 6'], ['next', '右', 'M3 2l6 6-6 6']].map(([way, side, d]) => `<button type="button" class="slide" data-slide="${way}" aria-label="往${side}看其他島" hidden>${ARROW(d)}</button>`).join('');
const SLOGAN = '大家做的知識，<wbr>都住在這片海';
/** 搜尋的結果，瀏覽器程式會填。平常的內容標 data-browse，搜尋的時候收起來。 */
const FOUND = `<section data-found hidden>
<div class="bar"><h2 data-found-title></h2><button type="button" class="plain" data-clear>清除搜尋</button></div>
<div data-none hidden><p class="lead">你知道哪裡有嗎？貼上網址就好，不用註冊。</p><a class="big sunny" href="/my/#recommend">推薦一個站</a><h2 class="sub">先看看這些</h2></div>
<div class="cards" data-found-cards></div>
</section>
<p class="vh" role="status" data-found-note></p>`;

const ask = (a) => `<div class="sun"><div class="wrap ask">
<img src="${a.next}" alt="" width="200" height="150" loading="lazy">
<div><h2>你也做了一個，<wbr>或看過一個好的？</h2><p>貼上網址就好，不用註冊。</p></div>
<a class="big ink" href="/my/#recommend">推薦一個站</a>
</div></div>`;

const listOf = (sites) => ({ '@type': 'ItemList', numberOfItems: sites.length, itemListElement: sites.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: `${ORIGIN}/site/${s.id}/` })) });
/** 島的介紹。還沒寫的島用 about。 */
const introOf = (t) => t.intro || (t.about ? t.about + '。' : `跟${t.name}有關的站。`);

export function home(a) {
  const more = live.length > FOLD;
  return layout(a, {
    page: 'home', path: '/', title: `${NAME}｜免費的知識網站：${isles.slice(0, 4).map((i) => i.name).join('、')}`,
    desc: `收集網友和自己做的知識網站：${isles.map((i) => i.name).join('、')}。可以搜尋、加書籤，也歡迎推薦。免費，不用註冊。`,
    ld: [{ ...SITE, publisher: { '@type': 'Organization', name: NAME, url: ORIGIN + '/', logo: ORIGIN + a.touch } }, listOf(live)],
    sea: shore(a),
    body: `<main id="main" class="wrap list">
<section data-browse>
<div class="bar"><h2>新上架</h2></div>
${cards(a, live, { first: 4, cls: more ? ' fold' : '', attrs: ' data-cards' })}
${more ? `<button type="button" class="line unfold" data-unfold>看全部 ${live.length} 個</button>` : ''}
</section>
${FOUND}
<section class="what" data-browse>
<h2>知識烏托邦是什麼</h2>
<p>大家做的知識網站，收集在同一片海上，一座島是一個主題。每個站都打開看過才上架，每天檢查還打不打得開。免費，不用註冊。</p>
<ul>${isles.map((i) => `<li><a href="/tag/${i.slug}/">${i.name}島</a>${introOf(i)}</li>`).join('')}</ul>
</section>
</main>
${ask(a)}`,
  });
}

const PENCIL = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2.500 13.500l.8-3.300L11 2.500l2.500 2.500-7.700 7.700z"/></svg>';
const boxes = (key, name, opts) => `<fieldset><legend>${name}</legend><div>${opts.map((o) => `<label><input type="checkbox" data-filter="${key}" value="${o}">${o === 'yes' ? '手機可以看' : o}</label>`).join('')}</div></fieldset>`;

export function tag(a, t) {
  const isle = ISLES.includes(t), list = withTag(t.name);
  const homes = isle ? [t] : isles.filter((i) => subsIn(i).includes(t)); // 細分標籤可能出現在不只一座島
  const subs = homes.length === 1 ? subsIn(homes[0]) : [], filter = list.length >= FILTER_MIN;
  // 在島的頁面，細分標籤直接切換；在細分標籤自己的頁面，就是一般的連結
  const chip = (href, sub, name, on) => `<a class="chip" href="${href}"${isle ? ` data-sub="${sub}"` : ''}${on ? ` aria-current="${isle ? 'true' : 'page'}"` : ''}>${name}</a>`;
  const others = homes.length ? elsewhere(homes[0].name, 3, live, list) : [];
  return layout(a, {
    page: 'tag', path: `/tag/${t.slug}/`, title: `${t.name}：${isle ? t.about.replace(/站$/, '網站') : t.about || `跟${t.name}有關的網站`}｜${NAME}`,
    desc: `${introOf(t)}收錄 ${list.length} 個站：${list.slice(0, 6).map((s) => `${s.name}（${s.key}）`).join('、')}。`,
    ld: [{ '@type': 'CollectionPage', name: `${t.name}${isle ? '島' : ''}`, description: introOf(t), url: `${ORIGIN}/tag/${t.slug}/`, isPartOf: { '@id': SITE['@id'] }, mainEntity: listOf(list) }, trail([[`${t.name}${isle ? '島' : ''}`, `/tag/${t.slug}/`]])],
    lit: homes, sea: shore(a, homes, isle ? 'page' : 'true'),
    body: `<main id="main" class="wrap list">
<div data-browse>
<div class="bar"><h1>${t.name}${isle ? '島' : ''}</h1></div>
<p class="about">${introOf(t)}</p>
${subs.length || filter ? `<div class="chips">${subs.length ? chip(`/tag/${homes[0].slug}/`, '', '全部', isle) + subs.map((x) => chip(`/tag/${x.slug}/`, x.name, x.name, x === t)).join('') : ''}${filter ? '<button type="button" class="text" data-open-filter aria-expanded="false" aria-controls="filter">篩選</button>' : ''}</div>` : ''}
${filter ? `<div class="filter" id="filter" hidden>${boxes('forms', '形式', ['互動', '圖解', '文章', '工具'])}${boxes('langs', '介面語言', [...new Set(list.flatMap((s) => s.langs))])}${boxes('mobile', '裝置', ['yes'])}</div>` : ''}
${cards(a, list, { level: 2, first: 4, attrs: ' data-cards' })}
<p class="empty" data-empty hidden>沒有符合的站。</p>
${others.length ? `<h2 class="sub">別座島上的</h2>\n${cards(a, others)}` : ''}
</div>
${FOUND}
</main>`,
  });
}

const draw = (path) => `<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const ACTS = { talk: draw('M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z'), share: draw('M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7'), report: draw('M5 22V4c4-2.5 8 2.5 14 0v10c-6 2.5-10-2.5-14 0') };
const COMMENTS = `<section class="needs-js" id="comments" aria-labelledby="ch"><h2 class="sub" id="ch">大家的留言</h2>
<ul class="says" data-says></ul><p class="dim" data-says-none hidden></p><button type="button" class="plain" data-says-more hidden></button>
<p class="said" role="status" data-says-said></p><button type="button" class="big sunny" data-write-open>寫一句話</button></section>`;
const COMMENT_SHEETS = `
<dialog class="sheet" data-write aria-labelledby="wh"><form method="dialog" data-write-form>
<h2 id="wh">寫一句話</h2>
<div class="write"><span data-me></span><textarea id="ct" name="text" rows="4" maxlength="${COMMENT_MAX}" aria-label="留言" aria-describedby="cw"></textarea></div>
<p class="dim" id="cw">大家馬上看得到，最多 ${COMMENT_MAX} 個字。不會顯示名字，旁邊是你養的小動物。請不要寫真名、學校和電話。</p>
<p class="said bad" role="alert" data-write-said></p>
<div class="two"><button type="submit" class="big ink">送出</button><button type="button" class="big hollow" data-close>取消</button></div>
</form></dialog>
<dialog class="sheet" data-act aria-labelledby="ah"><form method="dialog"><h2 id="ah">檢舉這則留言？</h2><p data-act-why></p><p class="said bad" role="alert" data-act-said></p>
<div class="two"><button type="submit" class="big ink" data-act-yes>檢舉</button><button type="button" class="big hollow" data-close>取消</button></div></form></dialog>`;

const langs = (list) => (list.length > 1 ? `有${list.slice(0, -1).join('、')}和${list.at(-1)}` : `${list[0]}介面`);
/** 介紹頁的兩行字。 */
export const facts = (s) => [`${s.cost}。${s.mobile ? '手機可以用' : '用電腦看比較好'}。`, `${s.author ? `${s.author}${/\w$/.test(s.author) ? ' ' : ''}做的，` : ''}${langs(s.langs)}。`];

/** 上面一張大圖，下面一排小圖。大圖那一格可以左右滑，後面三張等要看才載入。pics：[大圖, 小圖] 四組，第一組是封面。只有封面的站不放小圖。 */
const gallery = (s, pics) => {
  const says = [`「${s.name}」的畫面`, ...(s.pics || [])].map(esc);
  if (pics.length < 2) return `<div class="gallery"><div class="stage going"><img class="cover" src="${pics[0][0]}" alt="${says[0]}" width="960" height="600"></div></div>`;
  return `<div class="gallery" data-gallery>
<div class="stage going">${pics.map(([big], i) => `<img class="cover" src="${big}" alt="${says[i]}" width="960" height="600"${i ? ' loading="lazy" decoding="async"' : ''}>`).join('')}</div>
<div class="thumbs needs-js" role="group" aria-label="畫面">${pics.map(([, small], i) => `<button type="button" aria-label="第 ${i + 1} 張：${says[i]}" aria-pressed="${!i}"><img src="${small}" alt="" width="240" height="150"></button>`).join('')}</div>
</div>`;
};
export function site(a, s) {
  const isle = isleOf(s), v = a.view(s), next = nextSites(s), talk = s.talk !== false;
  return layout(a, {
    page: 'site', path: `/site/${s.id}/`, title: `${s.name}：${s.key}｜${NAME}`, desc: s.line + (s.can ? s.can.join('；') + '。' : ''), image: a.share[s.id], imageAlt: `「${s.name}」的畫面`,
    ld: [{
      '@type': 'WebPage', url: `${ORIGIN}/site/${s.id}/`, name: `${s.name}：${s.key}`, inLanguage: 'zh-Hant-TW', isPartOf: { '@id': SITE['@id'] }, primaryImageOfPage: { '@type': 'ImageObject', url: ORIGIN + a.share[s.id] }, datePublished: s.added, dateModified: s.updated || s.added,
      mainEntity: { '@type': isle.slug === 'fortune' ? 'WebSite' : ['WebSite', 'LearningResource'], name: s.name, url: s.url, description: s.line, about: s.tags, keywords: [...s.tags, ...(s.aliases || [])].join('、'), inLanguage: s.langs.map((x) => ({ 中文: 'zh-Hant', 英文: 'en' })[x] || x), isAccessibleForFree: s.cost.startsWith('免費'), ...(s.author && { author: { '@type': 'Person', name: s.author } }) },
    }, trail([[`${isle.name}島`, `/tag/${isle.slug}/`], [s.name, `/site/${s.id}/`]])],
    sea: `<div class="wrap"><a class="back b-${isle.slug}" href="/tag/${isle.slug}/"><svg aria-hidden="true" focusable="false" width="12" height="16" viewBox="0 0 12 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2L3 8L9 14"/></svg><img src="${a.isles[isle.slug]}" alt="" width="200" height="150">回${isle.name}島</a></div>`,
    body: `<main id="main" class="wrap list" data-id="${s.id}" data-name="${esc(s.name)}">
<div class="intro i-${isle.slug}">
${gallery(s, a.pics?.[s.id] || [[v.wide, v.wide]])}
<div>
<h1>${esc(s.name)}</h1>
<p class="lead">${esc(s.line)}</p>
<div class="go"><a class="big sunny" href="${esc(s.url)}" target="_blank" rel="noopener" data-out="${s.id}">打開網站${OUT}</a><button type="button" class="big keep needs-js" data-save="${s.id}" data-words aria-pressed="false">${BOOKMARK}<span>書籤</span></button></div>
<div class="three needs-js">${talk ? `<a href="#comments">${ACTS.talk}<span>留言<span data-says-count></span></span></a>` : ''}<button type="button" data-share>${ACTS.share}分享</button><button type="button" data-report>${ACTS.report}回報</button></div>
<p class="said" role="status" data-said></p>
<p class="facts">${facts(s).map(esc).join('<br>')}</p>
${s.note ? `<p class="facts"><b>先知道：</b>${esc(s.note)}</p>` : ''}
${s.can?.length ? `<h2 class="sub">在這裡可以</h2>\n<ul class="can">${s.can.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
</div>
</div>
<div class="more${s.start ? ' two-up' : ''}">
<section><h2 class="sub">這是什麼樣的站</h2>${s.more.map((x) => `<p>${esc(x)}</p>`).join('')}</section>
${s.start ? `<section><h2 class="sub">先看這些</h2><div class="chips">${s.start.map(([name, to]) => `<a class="chip" href="${esc(startUrl(s, to))}" target="_blank" rel="noopener" data-out="${s.id}">${esc(name)}</a>`).join('')}</div></section>` : ''}
</div>
${talk ? COMMENTS : ''}
${next.length ? `<h2 class="sub">下一站</h2>\n<ul class="next">${next.map((x) => row(a.view(x))).join('\n')}</ul>` : ''}
</main>
<dialog class="sheet" data-sheet aria-labelledby="rh"><form method="dialog" data-report-form>
<h2 id="rh">回報這個站</h2>
<fieldset class="picks"><legend class="vh">哪裡有問題</legend>${Object.entries(WHYS).map(([k, v]) => `<label class="pick"><input type="radio" name="why" value="${k}" required><span>${v}</span></label>`).join('')}</fieldset>
<label for="rn" class="b">想補充的話<span>（可以不寫）</span></label>
<textarea id="rn" name="note" rows="3" maxlength="140"></textarea>
<p class="said" role="status" data-report-said></p>
<div class="two"><button type="submit" class="big ink">送出</button><button type="button" class="big hollow" data-close>取消</button></div>
</form></dialog>${talk ? COMMENT_SHEETS : ''}`,
  });
}

const sticker = (a, x) => `<li data-sticker="${x.id}"><img src="${a.play('sticker-' + x.id)}" alt="" width="112" height="116" loading="lazy"><b>${x.name}</b><small>${x.how}</small></li>`;
const act = (a, name, label, img, small = '') => `<button type="button" data-${name}><img src="${a.play(img)}" alt="" width="60" height="57"><b>${label}</b>${small}</button>`;
/** 我的：第一頁是我的島，後面是書籤、看過的、貼紙、推薦一個站、設定。內容都在這台裝置，所以整頁靠瀏覽器程式。 */
export function my(a) {
  return layout(a, {
    page: 'my', path: '/my/', title: `我的｜${NAME}`, desc: '你的島、小動物、書籤、看過的站和貼紙，都只存在這台裝置。也在這裡推薦一個站、改設定。', noindex: true,
    head: a.my.map((x) => `<link rel="modulepreload" href="${x}">`).join(''),
    sea: `<div class="wrap den">
<h1 class="vh">我的</h1>
<noscript><p>這一頁需要打開瀏覽器的 JavaScript 才能用。</p></noscript>
<div class="tabs needs-js" data-tabs>${[['home', '我的島'], ['marks', '書籤'], ['seen', '看過的'], ['stickers', '貼紙'], ['recommend', '推薦'], ['settings', '設定']].map(([k, v]) => `<a href="#${k}">${v}</a>`).join('')}</div>
<section class="home needs-js" data-tab="home" data-home aria-label="我的島" hidden>
<div class="land"><button type="button" class="plaque" data-plaque hidden><b></b>${PENCIL}</button>
<div class="heaven" data-heaven aria-hidden="true"></div>
<div class="field" data-field>${shoal(a, 'mine', ['ring', 'breaker'])}<img class="soil" data-soil alt="" width="608" height="326">${shoal(a, 'mine', ['wash', 'splash'])}<img class="frost" data-frost alt="" width="608" height="326" hidden><div class="puddles" data-puddles aria-hidden="true"></div><p class="bubble" role="status" data-bubble hidden></p></div><p class="vh" data-air></p></div>
<div class="falling" data-falling aria-hidden="true"></div>
<div class="side">
<div data-first hidden><h2>挑一顆蛋</h2><p>點一顆蛋，先看看裡面是誰。</p></div>
<div data-panel hidden>
<h2 class="typed"><span data-pet-name></span> <button type="button" class="plain" data-rename>改名字</button></h2><p data-pet-kind></p><p data-pet-state></p><p class="meter" data-meter aria-hidden="true"></p>
<div class="acts" data-acts>${act(a, 'feed', '餵小魚', 'fish', '<small></small>')}${act(a, 'ball', '玩球', 'ball')}${act(a, 'dress', '帽子', 'icon-straw')}${act(a, 'fix', '佈置', 't-palm')}${act(a, 'shot', '拍照', 'camera')}</div>
<button type="button" class="line nest" data-nest></button>
</div>
<div class="tray" data-tray hidden><div class="tools"><p role="status" data-tray-say></p><button type="button" class="line" data-turn hidden>轉向</button><button type="button" class="line" data-stow hidden>收起來</button><button type="button" class="line finish" data-tray-done>好了</button></div><div class="shelf" data-shelf></div></div>
</div>
</section>
</div>
<dialog class="sheet naming" data-ask><form method="dialog"><img data-ask-art alt="" width="120" height="100"><h2 class="typed" data-ask-title></h2><label class="vh" for="newname">名字，最多 8 個字</label><div class="row"><input id="newname" type="text" maxlength="8" autocomplete="off" placeholder="最多 8 個字"><button type="button" class="line" data-ask-idea>幫我想</button></div><button class="big sunny" value="ok">就叫這個</button><button class="plain" value="">之後再說</button></form></dialog>
<dialog class="sheet photo" data-photo aria-labelledby="shot"><form method="dialog"><h2 id="shot">拍好了！</h2><img data-photo-card alt="" width="1500" height="1050">
<p>圖片只在你的裝置上。<br>按了存不了的話，長按圖片。</p><div class="row"><button type="button" class="big sunny" data-photo-share>傳給家人</button><a class="big sunny" data-photo-save>存圖片</a></div><button class="plain" value="">關掉</button></form></dialog>
<dialog class="sheet peek" data-peek aria-labelledby="peeked"><form method="dialog">
<div class="turning"><button type="button" data-peek-go="-1" aria-label="上一顆">${ARROW('M9 2L3 8L9 14')}</button><span class="me" data-peek-art></span><button type="button" data-peek-go="1" aria-label="下一顆">${ARROW('M3 2L9 8L3 14')}</button></div>
<div role="status"><h2 class="typed" id="peeked" data-peek-name></h2><p data-peek-say></p></div>
<ol class="grows" data-peek-grows></ol>
<p class="note" data-peek-note hidden></p><button class="big sunny" value="ok" data-peek-ok autofocus></button><button class="plain" value="">先不要</button></form></dialog>`,
    body: `<main id="main" class="narrow inner needs-js">
<section id="home" data-tab="home" aria-label="去逛島和日記" hidden>
<h2 class="typed" data-trip-title></h2><p data-trip-say></p><p class="today" data-today></p>
<ul class="trips">${isles.map((i) => `<li><a class="i-${i.slug}" href="/tag/${i.slug}/"><img src="${a.isles[i.slug]}" alt="" width="200" height="150" loading="lazy"><b>${i.name}島</b><span>${Object.entries(THINGS).filter(([, t]) => t[1] === i.slug).map(([id, t]) => `<img data-souvenir="${id}" src="${a.play('t-' + id)}" alt="${t[0]}" width="40" height="38" loading="lazy">`).join('')}</span></a></li>`).join('')}</ul>
<h2 class="typed" data-zoo-title></h2><p data-zoo-say></p><ul class="zoo" data-zoo></ul>
<div data-diary hidden><h2 class="typed" data-diary-title></h2><ol class="diary" data-diary-list></ol></div>
</section>
<section id="marks" data-tab="marks" aria-label="書籤" hidden>
<p class="hint" data-inapp hidden></p>
<div class="kept">
<ul class="saved" data-list></ul>
<div class="none" data-empty hidden><img src="${a.next}" alt="" width="200" height="150"><p class="lead">還沒有書籤。看到喜歡的站，按一下書籤圖示就會收在這裡。</p><a class="big sunny" href="/">去逛逛</a></div>
<p class="vh" role="status" data-undo-said></p>
<div class="undo" data-undo-bar hidden><span data-undo-name></span><button type="button" data-undo-drop>復原</button></div>
</div>
<p class="aside">換手機或換瀏覽器？<a href="#settings">到設定匯出、匯入</a></p>
</section>
<section id="seen" data-tab="seen" aria-label="看過的" hidden>
<div data-seen></div>
<p class="empty" data-seen-none hidden>還沒有。打開過的站會排在這裡，忘了名字也找得到。</p>
<div class="wipe"><p role="status" data-seen-said></p><button type="button" class="plain" data-seen-undo hidden>復原</button><button type="button" class="plain" data-seen-clear>清掉看過的</button></div>
</section>
<section id="stickers" data-tab="stickers" aria-label="貼紙" hidden>
<p data-sticker-count></p>
<h2 class="sub">島的貼紙</h2>
<ul class="album">${isles.map((i) => sticker(a, isleSticker(i))).join('')}</ul>
<h2 class="sub">別的貼紙</h2>
<ul class="album">${STICKERS.map((x) => sticker(a, x)).join('')}</ul>
</section>
<section id="recommend" data-tab="recommend" aria-label="推薦一個站" hidden>
<h2>推薦一個站</h2>
<p>自己做的，或看過覺得好的，都可以。不用註冊。</p>
<form class="form" data-rec novalidate>
<div><label for="url" class="b">網址</label><input id="url" name="url" type="url" inputmode="url" placeholder="https://" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="500" required aria-describedby="url-said"><p class="said bad" id="url-said" role="alert" data-url-said></p></div>
<div><label for="why" class="b">可以學到什麼？<span>（可以不寫）</span></label><textarea id="why" name="note" rows="2" maxlength="140"></textarea></div>
<fieldset class="picks"><legend class="b">像哪個標籤？<span>（可以不選）</span></legend>${TAGS.map((t) => `<label class="pick"><input type="checkbox" name="tags" value="${t.name}"><span>${t.name}</span></label>`).join('')}<label class="pick"><input type="checkbox" name="tags" value="" data-none><span>都不像</span></label></fieldset>
<label class="check"><input type="checkbox" name="mine">這是我做的</label>
<button type="submit" class="big sunny">送出</button>
<p class="said" role="status" data-rec-said></p>
</form>
<div class="box sunny" data-thanks hidden><p class="d done" tabindex="-1">收到了，謝謝！</p><p>結果會出現在下面，再回來這頁看。</p><button type="button" class="line" data-again>再推薦一個</button></div>
<p class="rules">不收：要登入或付費才看得到的、賣課的、內容農場、沒寫來源的醫療和投資建議。</p>
<div data-mine hidden><h2>你推薦過的</h2><ul class="mine" data-mine-list></ul></div>
</section>
<section id="settings" data-tab="settings" aria-label="設定" hidden>
<h2>首頁的島</h2>
<fieldset class="sizes"><legend class="vh">首頁的島要多大</legend>${[['big', '大島', '鋪滿畫面，小手好按'], ['', '小島', '排成一排，先看到站']].map(([v, name, say]) => `<label><input type="radio" name="size" value="${v}"><span class="size"><span class="mini${v ? ' two' : ''}"><span>${isles.slice(0, 5).map((i) => `<img src="${a.isles[i.slug]}" alt="" width="200" height="150">`).join('')}</span><i></i><i></i></span><b>${name}</b><small>${say}</small></span></label>`).join('')}</fieldset>
<div class="pond" id="isles"><h3>照你喜歡的排</h3><p>拖動島，或按箭頭。</p>
<p class="vh" role="status" data-moved></p>
<ul class="spots arranging" data-ordered>
${isles.map((i) => `<li data-key="${i.slug}" data-name="${i.name}"><div class="isle"><img class="art" src="${a.isles[i.slug]}" alt="" width="200" height="150" draggable="false"><span class="d">${i.name}</span></div><div class="shift"><button type="button" data-move="-1" aria-label="${i.name}往前移">${ARROW('M9 2L3 8L9 14')}</button><button type="button" data-move="1" aria-label="${i.name}往後移">${ARROW('M3 2L9 8L3 14')}</button></div></li>`).join('\n')}
</ul><script src="${a.first}"></script>
<button type="button" class="line" data-reset hidden>排回原本的</button></div>
<h2 class="sub">動畫和小動物</h2>
<div class="switches">
<label><span><b>動畫</b><small>海浪、島和小動物會動</small><small data-device-still hidden>你的裝置設定了減少動態效果，所以這裡也不會動。</small></span><input type="checkbox" role="switch" data-without="calm"></label>
<label><span><b>小動物和貼紙</b><small>關掉就不會出現，也不會跳訊息。東西都會留著。</small></span><input type="checkbox" role="switch" data-without="nopets"></label>
</div>
<section class="box">
<h2>換手機或換瀏覽器</h2>
<p>書籤只存在這台裝置。先在這裡匯出，再到新的那台匯入。島和小動物還不能搬。</p>
<div class="two"><button type="button" class="big hollow" data-open="out" aria-expanded="false" aria-controls="out">匯出</button><button type="button" class="big hollow" data-open="in" aria-expanded="false" aria-controls="in">匯入</button></div>
<div id="out" class="panel" hidden>
<div class="two"><button type="button" class="big white" data-file>存成檔案</button><button type="button" class="big white" data-copy>複製代碼</button></div>
<div data-code-box hidden><label for="mycode" class="b">你的代碼</label><input id="mycode" type="text" readonly data-code></div>
<p class="said" role="status" data-exported></p>
<p>檔案也能直接匯入瀏覽器的書籤。</p>
</div>
<div id="in" class="panel" hidden>
<div data-asking>
<label class="big white filepick"><input type="file" accept=".html,.htm,.txt,text/html,text/plain" data-pick><span>選檔案</span></label>
<form data-paste><label for="code" class="b">或貼上代碼</label><div class="row"><input id="code" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="KT1:…"><button type="submit" class="line">匯入</button></div></form>
<p class="said" role="status" data-import-said></p>
<p>現有的書籤都會留著。</p>
</div>
<div data-done hidden><p class="d done" tabindex="-1" data-added></p><ul class="can" data-detail></ul><div class="two"><button type="button" class="big ink" data-ok>看書籤</button><button type="button" class="big hollow" data-undo>復原這次匯入</button></div></div>
</div>
</section>
</section>
</main>`,
  });
}

export const notFound = (a) => layout(a, {
  page: 'lost', path: '/404', title: `找不到這一頁｜${NAME}`, desc: '這個網址沒有東西。', noindex: true,
  body: `<main id="main" class="narrow inner lost"><img src="${a.next}" alt="" width="200" height="150"><h1>這裡沒有島</h1><p>網址可能打錯了，或這個站已經下架。</p><a class="big ink" href="/">回首頁</a></main>`,
});
