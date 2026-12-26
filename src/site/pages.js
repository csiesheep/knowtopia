// 每一頁的內容。a 是建置時算好的檔名與插圖。
import { ISLES, SUBS, TAGS, isleOf, live, withTag } from '../shared/data.js';
import { WHYS } from '../shared/words.js';
import { card, tagLink } from './card.js';
import { NAME, ORIGIN, esc, layout, searchForm } from './html.js';

export const FOLD = 12; // 新上架先顯示幾個
const FILTER_MIN = 4;   // 站少於這個數，標籤頁不顯示篩選

const subsIn = (isle) => SUBS.filter((t) => live.some((s) => s.tags[0] === isle.name && s.tags.includes(t.name)));
const isleNote = (isle) => { const subs = subsIn(isle).slice(0, 2); return `${withTag(isle.name).length} 個站${subs.length ? '，含' + subs.map((t) => t.name).join('、') : ''}`; };
const isles = ISLES.filter((i) => withTag(i.name).length);

export function home(a) {
  const title = `${NAME}｜大家做的知識網站`;
  return layout(a, {
    page: 'home', path: '/', title,
    desc: `收集網友和自己做的知識網站：${isles.map((i) => i.name).join('、')}。可以搜尋、加書籤，也歡迎推薦。免費，不用註冊。`,
    head: `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: NAME, url: ORIGIN + '/', inLanguage: 'zh-TW' })}</script>`,
    body: `<div class="sea"><div class="wrap hero">
<div class="hero-text">
<h1>大家做的<wbr>知識網站，<wbr>都住在<wbr>這片海上</h1>
<p class="lead">一座島是一個分類。<wbr>點一座島，<wbr>看島上有哪些站。</p>
${searchForm('<p class="find-note" role="status" data-find-note></p>')}
</div>
<nav class="isles" aria-label="分類">
${isles.map((i) => `<a class="isle" href="/tag/${i.slug}/" data-isle="${i.slug}">${a.isles[i.slug]}<span class="d">${i.name}</span><small>${isleNote(i)}</small></a>`).join('\n')}
<a class="isle" href="/recommend/">${a.isles.next}<span class="d">下一座島</span><small>等你推薦</small></a>
</nav>
</div></div>
<main id="main" class="wrap new">
<div class="bar" id="new"><h2 data-heading>新上架</h2><span class="dim" data-count>${live.length} 個站</span><button type="button" class="line" data-clear hidden>看全部</button></div>
<div class="cards${live.length > FOLD ? ' fold' : ''}" data-cards>
${live.map((s, i) => card(a, s, i)).join('\n')}
</div>
${live.length > FOLD ? `<button type="button" class="line unfold" data-unfold>看全部 ${live.length} 個</button>` : ''}
<p class="empty" data-empty hidden>沒有符合的站。知道哪裡有？<a href="/recommend/">推薦給我們</a>。</p>
</main>
<div class="sun"><div class="wrap ask">
<div><h2>你也做了一個，<wbr>或看過一個好的？</h2><p>貼上網址就好，不用註冊。上架或沒上，都會告訴你原因。</p></div>
<a class="big ink" href="/recommend/">推薦一個站</a>
</div></div>`,
  });
}

const boxes = (key, name, opts) => `<fieldset><legend>${name}</legend><div>${opts.map((o) => `<label><input type="checkbox" data-filter="${key}" value="${o}">${o === 'yes' ? '手機可以看' : o}</label>`).join('')}</div></fieldset>`;

export function tag(a, t) {
  const isle = ISLES.includes(t), list = withTag(t.name), subs = isle ? subsIn(t) : [];
  const others = isles.filter((i) => i !== t);
  const chip = (href, sub, name, n, on) => `<a class="chip" href="${href}" data-sub="${sub}"${on ? ' aria-current="true"' : ''}>${name} ${n}</a>`;
  const about = isle ? t.about : `跟${t.name}有關的站`;
  return layout(a, {
    page: 'tag', path: `/tag/${t.slug}/`, title: `${t.name}｜${NAME}`,
    desc: `${about}，${list.length} 個：${list.slice(0, 6).map((s) => s.name).join('、')}。`,
    body: `<div class="sea"><div class="wrap tag-head">${isle ? a.isles[t.slug] : ''}<div><h1>${t.name}</h1><p>${about}，${list.length} 個</p></div></div></div>
<main id="main" class="wrap inner">
${subs.length || list.length >= FILTER_MIN ? `<div class="chips">${subs.length ? `<h2 class="small">再細分</h2>${chip(`/tag/${t.slug}/`, '', '全部', list.length, true)}${subs.map((x) => chip(`/tag/${x.slug}/`, x.name, x.name, list.filter((s) => s.tags.includes(x.name)).length)).join('')}` : ''}
${list.length >= FILTER_MIN ? '<button type="button" class="text" data-open-filter aria-expanded="false" aria-controls="filter">篩選</button>' : ''}</div>` : ''}
${list.length >= FILTER_MIN ? `<div class="filter" id="filter" hidden>${boxes('forms', '形式', ['互動', '圖解', '文章', '工具'])}${boxes('langs', '介面語言', [...new Set(list.flatMap((s) => s.langs))])}${boxes('mobile', '裝置', ['yes'])}</div>` : ''}
<div class="cards" data-cards>
${list.map((s, i) => card(a, s, i, 2)).join('\n')}
</div>
<p class="empty" data-empty hidden>沒有符合的站。</p>
<h2>${isle ? '其他島' : '所有的島'}</h2>
<div class="mini-isles">${others.map((i) => `<a href="/tag/${i.slug}/" data-isle="${i.slug}">${a.isles[i.slug]}<span>${i.name} ${withTag(i.name).length}</span></a>`).join('')}</div>
</main>`,
  });
}

export function site(a, s) {
  const isle = isleOf(s), others = live.filter((x) => x !== s && x.tags[0] === isle.name).slice(0, 4);
  const rows = [
    s.author && ['作者', s.mine ? `${s.author}（自己做的站）` : s.author],
    ['形式', s.forms.join('、')], ['介面語言', s.langs.join('、')],
    ['裝置', s.mobile ? '手機、電腦都可以看' : '用電腦看比較好'], ['費用', s.cost], s.note && ['先知道', s.note],
  ].filter(Boolean);
  return layout(a, {
    page: 'site', path: `/site/${s.id}/`, title: `${s.name}｜${NAME}`, desc: s.line + (s.can ? s.can.join('；') + '。' : ''), image: a.shots[s.id].jpg,
    body: `<main id="main" class="narrow" data-id="${s.id}" data-name="${esc(s.name)}">
<img class="cover" src="${a.shots[s.id].jpg}" alt="「${esc(s.name)}」打開的第一個畫面" width="1280" height="720">
<div class="inner">
<div class="tags">${s.tags.map((t) => tagLink(t, s)).join('')}</div>
<h1>${esc(s.name)}</h1>
<p class="lead">${esc(s.line)}</p>
<a class="big sunny" href="${esc(s.url)}" target="_blank" rel="noopener" data-out="${s.id}">打開這個站</a>
<div class="three needs-js"><button type="button" class="line" data-save="${s.id}" data-words aria-pressed="false">加書籤</button><button type="button" class="line" data-share>分享</button><button type="button" class="line" data-report>回報</button></div>
<p class="said" role="status" data-said></p>
${s.can?.length ? `<h2>在這裡可以</h2>\n<ul class="can">${s.can.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
<h2>${isle.name}島上的其他站</h2>
${others.length ? `<div class="cards one">${others.map((x) => card(a, x)).join('\n')}</div>`
    : `<div class="alone">${a.isles[isle.slug]}<p>目前只有這一個。<br><a href="/recommend/">推薦第二個</a></p></div>`}
</div>
</main>
<dialog class="sheet" data-sheet aria-labelledby="rh"><form method="dialog" data-report-form>
<h2 id="rh">回報這個站</h2>
<fieldset class="picks"><legend class="vh">哪裡有問題</legend>${Object.entries(WHYS).map(([k, v]) => `<label class="pick"><input type="radio" name="why" value="${k}" required><span>${v}</span></label>`).join('')}</fieldset>
<label for="rn" class="b">想補充的話<span>（可以不寫）</span></label>
<textarea id="rn" name="note" rows="3" maxlength="140"></textarea>
<p class="said" role="status" data-report-said></p>
<div class="two"><button type="submit" class="big ink">送出</button><button type="button" class="big hollow" data-close>取消</button></div>
</form></dialog>`,
  });
}

export function bookmarks(a) {
  return layout(a, {
    page: 'bookmarks', path: '/bookmarks/', title: `書籤｜${NAME}`, desc: '你存下來的知識網站。可以匯出成檔案或代碼，換手機、換電腦再匯入。', noindex: true,
    body: `<main id="main" class="narrow inner">
<h1>書籤</h1>
<noscript><p>書籤需要打開瀏覽器的 JavaScript 才能用。</p></noscript>
<div class="needs-js">
<p class="dim" data-total></p>
<p class="hint" data-inapp hidden></p>
<ul class="saved" data-list></ul>
<section class="box sunny">
<h2>匯出</h2>
<p>換手機、換電腦前先匯出。檔案也能直接匯入瀏覽器的書籤。</p>
<div class="two"><button type="button" class="big ink" data-file>存成檔案</button><button type="button" class="big hollow" data-copy>複製代碼</button></div>
<div data-code-box hidden><label for="mycode" class="b">你的代碼</label><input id="mycode" type="text" readonly data-code></div>
<p class="said" role="status" data-exported></p>
</section>
<section class="box">
<h2>匯入</h2>
<p>會加進現在的書籤，不會蓋掉原本的。</p>
<div data-asking>
<label class="big blue filepick"><input type="file" accept=".html,.htm,.txt,text/html,text/plain" data-pick><span>選檔案</span></label>
<form data-paste><label for="code" class="b">或貼上代碼</label><div class="row"><input id="code" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="KT1:…"><button type="submit" class="line">匯入</button></div></form>
<p class="said" role="status" data-import-said></p>
</div>
<div data-done hidden><p class="d done" tabindex="-1" data-added></p><ul class="can" data-detail></ul><div class="two"><button type="button" class="big ink" data-ok>好</button><button type="button" class="big hollow" data-undo>復原這次匯入</button></div></div>
</section>
</div>
</main>`,
  });
}

export function recommend(a) {
  return layout(a, {
    page: 'recommend', path: '/recommend/', title: `推薦一個站｜${NAME}`, desc: '自己做的，或看過覺得好的知識網站，貼上網址就能推薦。不用註冊，上架或沒上都會告訴你原因。',
    body: `<main id="main" class="narrow inner">
<h1>推薦一個站</h1>
<p>自己做的，或看過覺得好的，都可以。不用註冊。</p>
<noscript><p>推薦需要打開瀏覽器的 JavaScript 才能用。</p></noscript>
<form class="form needs-js" data-rec novalidate>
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
</main>`,
  });
}

export const notFound = (a) => layout(a, {
  page: 'lost', path: '/404', title: `找不到這一頁｜${NAME}`, desc: '這個網址沒有東西。', noindex: true,
  body: `<main id="main" class="narrow inner lost">${a.isles.next}<h1>這裡沒有島</h1><p>網址可能打錯了，或這個站已經下架。</p><a class="big ink" href="/">回首頁</a></main>`,
});
