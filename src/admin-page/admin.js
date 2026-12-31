import { ADDED, ISLES, SITES, SLUGS } from 'virtual:data';
import { $, $$, h } from '../client/dom.js';
import { PETS, THINGS } from '../shared/play.js';
import { REASONS, SUBS_MAX, TAG_MAX, WHYS } from '../shared/words.js';

const API = '/knowtopia/api/';
const REFS = { threads: 'Threads', google: 'Google', bing: 'Bing', yahoo: 'Yahoo', direct: '直接打網址', line: 'LINE', other: '其他' };
const nameOf = Object.fromEntries(SITES.map((s) => [s.id, s.name])), isleOf = Object.fromEntries(ISLES.map((i) => [i.slug, i.name])), tagOf = Object.fromEntries(Object.entries(SLUGS).map(([name, slug]) => [slug, name]));
const subNames = [...new Set(SITES.flatMap((s) => s.tags.slice(1)))];
const md = (day) => day.slice(5).split('-').map(Number).join('/');
const when = (ms) => md(new Date(ms + 8 * 3600000).toISOString().slice(0, 10));
const say = (text) => { const w = $('[data-wrong]'); w.hidden = !text; w.textContent = text || ''; };

async function call(path, body) {
  const r = await fetch(API + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (r.status === 401 || r.redirected) throw new Error('登入過期了，請重新整理這一頁。');
  if (!r.ok) throw new Error('沒有成功，等一下再試。');
  return r.json();
}
const guard = async (work) => { try { await work(); say(); } catch (e) { say(e instanceof TypeError ? '連不上。可能是登入過期或沒有網路，請重新整理這一頁。' : e.message); } };

// ---- 統計 ----
const FEW = 20; // 不到這麼多人，就不寫百分比
const WHEN = { today: '昨天這時候', '7d': '前 7 天', '30d': '前 30 天' }, THAN = { today: '比昨天', '7d': '比前 7 天', '30d': '比前 30 天' }, NAMES = { today: ['今天', '昨天'], '7d': ['這 7 天', '前 7 天'], '30d': ['這 30 天', '前 30 天'] };
const DEVS = { mobile: '手機', desktop: '電腦' };
const count = (n) => n.toLocaleString(), pct = (a, b) => `${Math.round((a / b) * 100)}%`;
const more = (d) => (d ? `${d > 0 ? '多' : '少'} ${count(Math.abs(d))}` : '一樣');
const sized = (el, prop, share) => { el.style[prop] = `${Math.min(100, share * 100)}%`; return el; };
const none = (text) => h('li', { class: 'none' }, text);
const live = SITES.filter((s) => !s.off);
/** 「24（55%）」；人太少就只寫人數。 */
const share = (n, of) => (of >= FEW ? `${count(n)}（${pct(n, of)}）` : count(n));
const row = (name, ...cells) => h('tr', {}, h('th', { scope: 'row' }, ...[name].flat()), ...cells.map((c) => (c instanceof Node ? c : h('td', {}, typeof c === 'number' ? count(c) : c))));
const barCell = (n, top) => h('td', { class: 'bar' }, sized(h('i'), 'width', n / top));
const rows = (sel, list, text, cols) => $(sel).replaceChildren(...(list.length ? list : [h('tr', {}, h('td', { class: 'none', colspan: cols }, text))]));

function numbers(s) {
  const num = (n, title, was, unit, note) => h('div', {}, h('b', {}, title), h('div', { class: 'd' }, count(n)), s.was && h('span', { class: 'than' }, n === was ? `跟${WHEN[s.range]}一樣` : `比${WHEN[s.range]}${more(n - was)} ${unit}`), h('small', {}, note));
  const w = s.was || {}, old = s.people - s.fresh;
  $('[data-nums]').replaceChildren(
    num(s.people, '來的人', w.people, '人', s.bots ? `扣掉 ${count(s.bots)} 個疑似機器人` : '一台裝置算一個人'),
    num(s.fresh, '第一次來的', w.fresh, '人', old ? `另外 ${count(old)} 人以前來過` : '看最近 90 天的紀錄'),
    num(s.open, '有打開站的人', w.open, '人', !s.people ? '還沒有人來' : s.people < FEW ? `來的 ${s.people} 人裡` : `來的人裡的 ${pct(s.open, s.people)}`),
    num(s.outs, '打開幾次', w.outs, '次', s.open ? `有打開的人，每人 ${(s.outs / s.open).toFixed(1)} 次` : `現在有 ${live.length} 個站`));
}

/** 折線：到這時候一共來了幾人。實線是這段時間，虛線是前一段。滑過去、點一下、按左右鍵看每一格。 */
function trend(s) {
  const { now, was, cells, at, from } = s.line, [mine, theirs] = NAMES[s.range], box = $('[data-line]'), said = $('[data-line-said]');
  const total = was ? was.at(-1) : 0, most = Math.max(s.people, total, 3), unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((u) => u * 4 >= most * 1.12) || most, top = unit * Math.max(2, Math.ceil((most * 1.12) / unit));
  const x = (i) => Math.min(i + 1, at) / cells, y = (n) => 1 - n / top, end = Math.min(1, at / cells);
  const path = (points, cls) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', points.map(([a, b], i) => `${i ? 'L' : 'M'}${(a * 100).toFixed(2)} ${(b * 100).toFixed(2)}`).join('')); p.setAttribute('class', cls); return p; };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const put = (el, left, up) => { sized(el, 'left', left); return sized(el, 'top', up); }, ticks = []; for (let n = unit; n <= top; n += unit) ticks.push(n);
  for (const n of ticks) svg.append(path([[0, y(n)], [1, y(n)]], 'grid'));
  if (was) svg.append(path([[0, 1], ...was.map((n, i) => [(i + 1) / cells, y(n)])], 'was'));
  svg.append(path([[0, 1], ...now.map((n, i) => [x(i), y(n)])], 'now'));
  // 兩個名字一個在線的上面、一個在下面，才不會疊在一起
  const i = now.length - 1, then = was ? (was[i - 1] || 0) + (was[i] - (was[i - 1] || 0)) * (at - i) : 0, ahead = s.people >= then;
  const tag = h('b', { class: `tag now ${ahead ? 'up' : 'down'} ${end < 0.3 ? 'right' : end > 0.7 || ahead ? 'left' : 'right'}` }, `${mine} ${count(s.people)}`), dot = h('i', { class: 'dot' }), rule = h('i', { class: 'rule', hidden: true });
  const kids = [svg, ...ticks.map((n) => { const t = h('span', { class: 'y' }, n === ticks.at(-1) && n < 1000 ? `${n} 人` : count(n)); return sized(t, 'top', y(n)); }), rule, put(dot, end, y(s.people)), put(tag, end, y(s.people))];
  const old = was && h('span', { class: 'tag was' }, `${theirs} ${count(total)}`); if (old) kids.push(old);
  box.replaceChildren(...kids);
  // 線一路往上，放在下面的時候要低過字的左邊那一頭；太低放不下就放上面
  if (old) { const low = y(was[Math.max(0, Math.floor(cells * (1 - old.offsetWidth / box.clientWidth)) - 1)]), under = ahead && low < 0.85; old.classList.add(under ? 'down' : 'up'); sized(old, 'top', under ? low : y(total)); }
  const name = (n) => (cells === 24 ? `${n + 1} 點` : md(new Date(Date.parse(from) + n * 86400e3).toISOString().slice(0, 10))), rest = was ? '累計人數' : `累計人數。${theirs}的紀錄不夠，先不比`;
  let on = -1;
  const show = (n) => {
    on = n; rule.hidden = n < 0; if (n < 0) { said.textContent = rest; return; }
    sized(rule, 'left', (n + 1) / cells);
    said.textContent = `${name(n)}：` + [n < now.length && `${mine} ${count(now[n])}`, was && `${theirs} ${count(was[n])}`].filter(Boolean).join('，');
  };
  const final = (was ? cells : now.length) - 1, near = (e) => { const r = box.getBoundingClientRect(); show(Math.max(0, Math.min(final, Math.round(((e.clientX - r.left) / r.width) * cells) - 1))); };
  box.onpointermove = box.onpointerdown = near; box.onpointerleave = box.onblur = () => show(-1);
  box.onkeydown = (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); show(Math.max(0, Math.min(final, on < 0 ? now.length - 1 : on + step))); } };
  box.setAttribute('aria-label', `到現在來了 ${s.people} 人` + (was ? `，${WHEN[s.range]} ${s.was.people} 人，${theirs}一共 ${total} 人` : '') + '。按左右鍵看每一格');
  $('[data-line-ends]').replaceChildren(...(cells === 24 ? [0, 6, 12, 18, 24].map((n) => `${n} 點`) : cells === 7 ? now.map((_, n) => name(n)) : [name(0), name(14), '今天']).map((t) => h('span', {}, t)));
  $('[data-line-ends]').classList.toggle('each', cells === 7);
  show(-1);
}

function steps(s) {
  const step = (label, n, of, note) => h('li', {}, h('div', {}, h('span', {}, label), h('span', {}, h('b', { class: 'd' }, count(n)), ' 人', of >= FEW && h('em', {}, pct(n, of)))), h('div', { class: 'track' }, sized(h('i'), 'width', of ? n / of : 0)), note && h('small', {}, note));
  const { base, back } = s.back;
  $('[data-steps]').replaceChildren(step('來的人', s.people, 0), step('有打開站', s.open, s.people), step('打開 2 個站以上', s.two, s.people),
    base ? step('隔天又回來', back, base, s.range === 'today' ? `昨天第一次來的 ${count(base)} 人裡，今天回來的` : `這段時間第一次來的 ${count(base)} 人裡（不含今天才來的）`) : h('li', {}, h('div', {}, h('span', {}, '隔天又回來')), h('small', {}, s.range === 'today' ? '昨天沒有第一次來的人。' : '還沒有人可以算，明天再看。')));
  $('.track i', $('[data-steps]')).style.width = s.people ? '100%' : '0';
}

const pageName = (k) => { const [kind, id] = k.split(':'); return kind === 'home' ? '首頁' : kind === 'my' ? '我的' : kind === 'tag' ? (isleOf[id] ? `${isleOf[id]}島` : `標籤：${tagOf[id] || id}`) : kind === 'site' ? `介紹：${nameOf[id] || id}` : '其他（找不到的頁）'; };
function people(s) {
  const top = (list) => Math.max(1, ...list.map((r) => r.n));
  for (const el of $$('[data-than]')) el.textContent = THAN[s.range];
  rows('[data-refs]', s.refs.map((r) => row(`${REFS[r.ref] || r.ref}・${DEVS[r.dev] || r.dev}`, barCell(r.n, top(s.refs)), r.n, r.was === null ? '－' : more(r.n - r.was), share(r.open, r.n))), '這段時間還沒有人來。', 5);
  rows('[data-pages]', s.pages.map((r) => row(pageName(r.k), r.n, share(r.open, r.n))), '12/28 才開始記，還沒有資料。', 3);
  rows('[data-srcs]', s.srcs.map((r) => row(r.k, r.n, share(r.open, r.n))), '還沒有人從加了記號的網址進來。', 3);
}

function daily(s) {
  const top = Math.max(1, ...s.daily.map((d) => d.n)), box = $('[data-days]');
  const show = (i) => { $('[data-readout]').textContent = `${md(s.daily[i].day)}：${count(s.daily[i].n)} 人${i === s.daily.length - 1 ? '（還沒過完）' : ''}`; [...box.children].forEach((b, j) => (i === j ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
  box.replaceChildren(...s.daily.map((d, i) => { const b = h('button', { type: 'button', 'aria-label': `${md(d.day)}，${d.n} 人` }, sized(h('i'), 'height', d.n / top)); for (const e of ['mouseenter', 'focus', 'click']) b.addEventListener(e, () => show(i)); return b; }));
  $('[data-ends]').replaceChildren(h('span', {}, md(s.daily[0].day)), h('span', {}, `最多一天 ${count(Math.max(...s.daily.map((d) => d.n)))} 人`), h('span', {}, '今天'));
  show(s.daily.length - 1);
}

// ---- 每個站 ----
const ZERO = { view: 0, out: 0, save: 0, seen: 0, went: 0 }, TOP = 10;
let tab = 'out', all = false;
function tabs(s) {
  const of = (id) => s.sites[id] || ZERO, ids = [...new Set([...live.map((x) => x.id), ...Object.keys(s.sites)])], lost = (id) => of(id).seen - of(id).went, added = (id) => ADDED[id] || '';
  const by = (...f) => (a, b) => { for (const g of f) { const x = g(a), y = g(b); if (x !== y) return x < y ? 1 : -1; } return 0; };
  const TABS = {
    out: ['最多人打開', ids.filter((id) => of(id).out).sort(by((id) => of(id).out, (id) => of(id).view)), '點的比例：看過介紹的人裡，有幾成打開了站。沒看介紹、直接打開的不算在裡面。', '還沒有人打開站。'],
    lost: ['看了沒打開', ids.filter((id) => lost(id) > 0).sort(by(lost, (id) => of(id).seen)), '照「看了介紹、但沒打開」的人數排。可以換一張圖，或把介紹寫得更清楚。', '沒有。看過介紹的人都打開了。'],
    fresh: ['新上架', live.map((x) => x.id).sort(by(added, (id) => of(id).out)), '最新上架的排前面。', '沒有。'],
    quiet: ['還沒人看', live.map((x) => x.id).filter((id) => !of(id).view && !of(id).out).sort(by(added)).reverse(), '這段時間沒有人看介紹、也沒有人打開。上架最久的排前面。', '沒有，每個站都有人看。'],
  };
  const [, list, why, empty] = TABS[tab], shown = all ? list : list.slice(0, TOP);
  $('[data-tabs]').replaceChildren(...Object.entries(TABS).map(([k, [name, x]]) => { const b = h('button', { type: 'button', 'aria-pressed': String(k === tab) }, k === 'quiet' ? `${name} ${x.length}` : name); b.addEventListener('click', () => { tab = k; all = false; tabs(s); $('[data-tabs] [aria-pressed=true]').focus(); }); return b; }));
  rows('[data-sites]', shown.map((id) => { const n = of(id); return row([nameOf[id] || id, (tab === 'fresh' || tab === 'quiet') && h('small', {}, `${md(added(id))} 上架`)], n.view, n.out, !n.seen ? '－' : n.seen < FEW ? '人太少' : pct(n.went, n.seen), n.save); }), empty, 5);
  $('[data-tab-why]').textContent = why;
  const rest = $('[data-all]'); rest.hidden = list.length <= TOP; rest.textContent = all ? '只看前 10 個' : `看全部 ${list.length} 個`; rest.onclick = () => { all = !all; tabs(s); };
}

function wanted(s) {
  const item = (name, note) => h('li', {}, h('span', {}, name), h('span', {}, note));
  const thin = s.isles.map((r) => ({ ...r, sites: live.filter((x) => x.tags.includes(isleOf[r.k])).length })).filter((r) => isleOf[r.k] && r.sites <= 3).slice(0, 5);
  $('[data-isles]').replaceChildren(...(thin.length ? thin.map((r) => item(`${isleOf[r.k]}島`, `${count(r.n)} 人點，只有 ${r.sites} 站`)) : [none('沒有。')]));
  $('[data-misses]').replaceChildren(...(s.misses.length ? s.misses.map((r) => item(r.k, `${count(r.n)} 人`)) : [none('沒有。')]));
}

// ---- 我的島 ----
const DID = { open: '打開「我的」', egg: '挑了蛋', hatch: '孵出小動物', pet: '照顧小動物', grow: '養大了', decor: '佈置島', photo: '拍明信片' }, SIZES = { egg: '蛋', baby: '寶寶', big: '長大了', captain: '船長' };
function mine({ range, mine: m }) {
  const bars = (sel, list, empty) => { const top = Math.max(1, ...list.map((r) => r[1])); $(sel).replaceChildren(...(list.length ? list.map(([name, n]) => h('li', {}, h('span', {}, name), sized(h('i'), 'width', n / top), h('b', {}, count(n)))) : [none(empty)])); };
  rows('[data-did]', Object.entries(DID).map(([k, v]) => row(v, m.did[k] || 0, m.was ? more((m.did[k] || 0) - (m.was[k] || 0)) : '－')), '', 3);
  bars('[data-pets]', m.pets.map((r) => [PETS[r.k] || r.k, r.n]), '還沒有人養。');
  const sizes = Object.fromEntries(m.sizes.map((r) => [r.k, r.n])); bars('[data-sizes]', m.sizes.length ? Object.entries(SIZES).map(([k, v]) => [v, sizes[k] || 0]) : [], '還沒有人養。');
  bars('[data-things]', m.things.filter((r) => r.k !== 'palm').slice(0, 8).map((r) => [THINGS[r.k]?.[0] || r.k, r.n]), '還沒有人擺。椰子樹一開始就有，不算。'); // 椰子樹一開始就在島上
  const { played, not } = m.stay, one = (label, { base, back }) => h('li', {}, h('div', {}, h('span', {}, label), h('span', {}, h('b', { class: 'd' }, count(back)), ` 人回來，共 ${count(base)} 人`, base >= FEW && h('em', {}, pct(back, base)))), h('div', { class: 'track' }, sized(h('i'), 'width', base ? back / base : 0)));
  $('[data-stay]').replaceChildren(...(played.base + not.base ? [one('第一天有玩', played), one('第一天沒玩', not)] : []));
  $('[data-stay-why]').textContent = !(played.base + not.base) ? '還不能算：要有人在 12/29 以後第一次來，再等一天。' : (range === 'today' ? '昨天第一次來的人，今天有沒有回來。' : '這段時間第一次來的人，隔天有沒有回來。') + (Math.min(played.base, not.base) < FEW ? '人還太少，先別下結論。' : '本來就比較喜歡這個網站的人，也比較會去玩，所以不一定是小動物的功勞。');
}
function draw(s) {
  for (const el of $$('[data-for]')) el.hidden = el.dataset.for !== s.range;
  numbers(s); trend(s); steps(s); people(s); daily(s); tabs(s); wanted(s); mine(s);
}
let asked = 0;
function load(range) {
  for (const b of $$('[data-range]')) b.setAttribute('aria-pressed', String(b.dataset.range === range));
  const mine = ++asked;
  return guard(async () => { const s = await call('stats?range=' + range); if (mine === asked) draw(s); });
}
for (const b of $$('[data-range]')) b.addEventListener('click', () => load(b.dataset.range));

// ---- 等你處理 ----
const button = (text, onClick, cls = '') => { const b = h('button', { type: 'button', class: `act ${cls}` }, text); b.addEventListener('click', onClick); return b; };
// 送出決定，回來的是新的清單
const decide = (li, path, body) => guard(async () => { $$('button', li).forEach((b) => { b.disabled = true; }); try { list(await call(path, body)); } finally { $$('button', li).forEach((b) => { b.disabled = false; }); } });
const open = (url, text) => h('a', { href: /^https?:/i.test(url) ? url : '#', target: '_blank', rel: 'noopener noreferrer' }, text);

const reasons = () => h('select', { 'aria-label': '不上架的原因' }, h('option', { value: '' }, '不上架的原因…'), ...Object.entries(REASONS).map(([k, v]) => h('option', { value: k }, v)));
// 很多件還沒看的時候：先挑出要的，剩下的一次處理
function restItem(recs) {
  const li = h('li'), reason = reasons();
  li.append(h('h3', {}, `還有 ${recs.length} 件沒看`), h('small', {}, '先把要上架的按好，剩下的可以一次處理。按錯了，每一件都能改回還沒決定。'), h('div', { class: 'row' }, reason, button(`這 ${recs.length} 件都不上架`, () => {
    if (!reason.value) return say('先選不上架的原因。');
    return confirm(`${recs.length} 件推薦都不上架？`) && decide(li, 'recs', { url_norms: recs.map((r) => r.url_norm), act: 'reject', reason: reason.value });
  })));
  return li;
}
let serial = 0;
function recItem(r) {
  const li = h('li'), id = 'r' + ++serial, send = (body) => decide(li, 'recs', { url_norm: r.url_norm, ...body });
  li.append(h('h3', {}, open(r.url, r.url_norm)), h('small', {}, [`${r.people} 個人推薦`, `${when(r.created_at)} 第一次送出`, r.mine && '有人說是自己做的', r.tags.length && `他們選的標籤：${r.tags.join('、')}`].filter(Boolean).join('・')), ...r.notes.map((n) => h('q', {}, n)));
  if (r.state !== 'pending') {
    li.append(h('div', { class: 'row' }, r.state === 'approved' ? h('span', { class: 'badge soon' }, `等下次更新：${[r.main, ...r.subs].join('、')}`) : h('span', { class: 'badge no' }, `沒有上架：${REASONS[r.reason]}`), button('改回還沒決定', () => send({ act: 'reset' }))));
    return li;
  }
  if (r.removed) li.append(h('p', {}, '這個站以前上架過，後來下架了。'));
  else if (r.before) li.append(h('p', {}, r.reason ? `以前沒有上架，原因：${REASONS[r.reason]}` : '以前按過上架。'));
  const pick = (type, value, on) => h('label', { class: 'pick' }, h('input', { type, name: id + type, value, checked: on }), h('span', {}, value));
  const main = h('input', { type: 'text', maxlength: 12, placeholder: '新的島', 'aria-label': '新的島的名稱', size: 8 }), sub = h('input', { type: 'text', maxlength: 40, placeholder: '新的細分，用、隔開', 'aria-label': '新的細分標籤', size: 18 });
  main.addEventListener('input', () => { if (main.value.trim()) $$('input[type=radio]', li).forEach((x) => { x.checked = false; }); });
  const guess = ISLES.find((i) => r.tags.includes(i.name))?.name;
  const reason = reasons();
  li.append(
    h('div', { class: 'row', role: 'group', 'aria-label': '主標籤' }, h('span', {}, '哪座島'), ...ISLES.map((i) => pick('radio', i.name, i.name === guess)), main),
    h('div', { class: 'row', role: 'group', 'aria-label': '細分標籤' }, h('span', {}, '細分'), ...subNames.map((n) => pick('checkbox', n, n !== guess && r.tags.includes(n))), sub),
    h('div', { class: 'row' }, button('上架', () => {
      const isle = main.value.trim() || $('input[type=radio]:checked', li)?.value;
      if (!isle) return say(`先選「${r.url_norm}」要放在哪座島。`);
      const subs = [...new Set([...$$('input[type=checkbox]:checked', li).map((x) => x.value), ...sub.value.split(/[、,，\s]+/).filter(Boolean)])].filter((x) => x !== isle), long = [isle, ...subs].find((x) => [...x].length > TAG_MAX);
      if (long) return say(`「${long}」太長了，標籤最多 ${TAG_MAX} 個字。`);
      if (subs.length > SUBS_MAX) return say(`細分標籤最多 ${SUBS_MAX} 個。`);
      return send({ act: 'approve', main: isle, subs });
    }, 'main'), reason, button('不上架', () => (reason.value ? send({ act: 'reject', reason: reason.value }) : say('先選不上架的原因。')))));
  return li;
}
function siteItem(path, r, lines) {
  const li = h('li'), send = (act, note) => decide(li, path, { site: r.site, act, note });
  li.append(h('h3', {}, r.url ? open(r.url, r.name) : r.name), ...lines);
  if (r.act) { li.append(h('div', { class: 'row' }, h('span', { class: 'badge soon' }, `等下次更新：${r.act === 'off' ? '下架' : '修改'}${r.note ? `（${r.note}）` : ''}`), button('改回還沒決定', () => send('reset')))); return li; }
  const note = h('input', { type: 'text', maxlength: 140, placeholder: '要改什麼（可以不寫）', 'aria-label': `${r.name} 要改什麼` });
  li.append(h('div', { class: 'row' }, note, button('下次更新時修改', () => send('fix', note.value), 'main'), button('下次更新時下架', () => send('off', note.value)), button('不用處理', () => send('none'))));
  return li;
}
let talks = 10; // 先列幾則留言
function commentItem(c) {
  const li = h('li'), send = (act) => decide(li, 'comments', { id: c.id, act });
  li.append(h('h3', {}, open(`https://knowtopia.csiesheep.com/site/${c.site}/?internal=1`, c.name)), h('q', {}, c.text), h('small', {}, [when(c.created_at), c.kept && c.flagged && '有人檢舉過，你放回去了'].filter(Boolean).join('・')));
  if (c.state !== 'up') li.prepend(c.state === 'held' ? h('span', { class: 'badge soon' }, '有人檢舉，先收起來了') : h('span', { class: 'badge no' }, '拿掉了'));
  li.append(h('div', { class: 'row' }, c.state !== 'up' && button('放回去', () => send('up'), c.state === 'held' ? 'main' : ''), c.state !== 'down' && button('拿掉', () => send('down'))));
  return li;
}
function list(t) {
  const fill = (sel, items, none) => $(sel).replaceChildren(...(items.length ? items : [h('li', { class: 'none' }, none)]));
  const order = { pending: 0, approved: 1, rejected: 2 };
  const left = t.recs.filter((r) => r.state === 'pending');
  fill('[data-recs]', [...(left.length > 10 ? [restItem(left)] : []), ...[...t.recs].sort((a, b) => order[a.state] - order[b.state] || a.created_at - b.created_at).map(recItem)], '沒有新的推薦。');
  fill('[data-reports]', t.reports.map((r) => siteItem('reports', r, r.items.flatMap((x) => [h('small', {}, `${when(x.created_at)}・${WHYS[x.why] || x.why}`), x.note && h('q', {}, x.note)]).filter(Boolean))), '沒有回報。');
  fill('[data-broken]', t.broken.map((r) => siteItem('broken', r, [h('small', {}, `連續 ${r.days} 天打不開（${r.code === 'unreachable' ? '連不上' : r.code}）`)])), '每個站都打得開。每天早上檢查一次。');
  const held = t.comments.filter((c) => c.state === 'held').length, some = t.comments.slice(0, Math.max(talks, held)), rest = t.comments.length - some.length;
  fill('[data-comments]', [...some.map(commentItem), ...(rest ? [h('li', { class: 'none' }, button(`再看 ${rest} 則`, () => { talks = Infinity; list(t); }))] : [])], '最近兩週沒有留言。');
  const n = { recs: left.length, comments: held, reports: t.reports.filter((r) => !r.act).length, broken: t.broken.filter((r) => !r.act).length };
  const todo = n.recs + n.reports + n.comments + n.broken; $('[data-left]').hidden = !todo; $('[data-left]').textContent = `等你處理 ${todo} 件`;
  $('[data-counts]').replaceChildren(...[['recs', '推薦等你看'], ['reports', '回報等你看'], ['comments', '留言等你看'], ['broken', '打不開的站']].map(([k, v]) => h('a', { href: '#' + k }, h('span', { class: 'd' }, n[k]), h('b', {}, v))));
}
// 重新整理就回到最上面：不要瀏覽器記住的位置，也不要停在網址的 #todo
history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
scrollTo({ top: 0, behavior: 'instant' });
addEventListener('popstate', () => { if (!location.hash) scrollTo({ top: 0, behavior: 'instant' }); }); // 按「等你處理」再按上一頁
load('today');
guard(async () => list(await call('todo')));
