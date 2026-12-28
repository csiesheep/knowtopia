import { ISLES, SITES } from 'virtual:data';
import { $, $$, h } from '../client/dom.js';
import { REASONS, SUBS_MAX, TAG_MAX, WHYS } from '../shared/words.js';

const API = '/knowtopia/api/';
const REFS = { threads: 'Threads', google: 'Google 搜尋', direct: '直接打網址', line: 'LINE', other: '其他' };
const nameOf = Object.fromEntries(SITES.map((s) => [s.id, s.name])), isleOf = Object.fromEntries(ISLES.map((i) => [i.slug, i.name]));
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
function bars(el, rows, none) {
  const top = Math.max(1, ...rows.map(([, n]) => n));
  el.replaceChildren(...(rows.length ? rows.map(([k, n]) => { const i = h('i'); i.style.width = `${(n / top) * 100}%`; return h('li', {}, h('span', {}, k), i, h('b', {}, n.toLocaleString())); }) : [h('li', { class: 'none' }, none)]));
}
function draw(s) {
  const num = (n, title, note) => h('div', {}, h('div', { class: 'd' }, n.toLocaleString()), h('b', {}, title), h('small', {}, note));
  $('[data-nums]').replaceChildren(
    num(s.people, '來的人', s.bots ? `扣掉 ${s.bots.toLocaleString()} 個疑似機器人` : '一台裝置算一個人'),
    num(s.outPeople, '有點出去的人', s.people ? `占 ${Math.round((s.outPeople / s.people) * 100)}%` : '還沒有人來'),
    num(s.outs, '點出去幾次', `${SITES.filter((x) => !x.off).length} 個站加起來`), num(s.saves, '加了幾次書籤', '匯入的不算'));
  const top = Math.max(1, ...s.daily.map((d) => d.n)), box = $('[data-days]');
  const show = (i) => { $('[data-readout]').textContent = `${md(s.daily[i].day)}：${s.daily[i].n} 人`; [...box.children].forEach((b, j) => (i === j ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
  box.replaceChildren(...s.daily.map((d, i) => { const bar = h('i'); bar.style.height = `${(d.n / top) * 100}%`; const b = h('button', { type: 'button', 'aria-label': `${md(d.day)}，${d.n} 人` }, bar); for (const e of ['mouseenter', 'focus', 'click']) b.addEventListener(e, () => show(i)); return b; }));
  $('[data-ends]').replaceChildren(h('span', {}, md(s.daily[0].day)), h('span', {}, '今天'));
  show(s.daily.length - 1);
  bars($('[data-refs]'), Object.entries(REFS).map(([k, v]) => [v, s.refs[k] || 0]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]), '這段時間還沒有人來。');
  bars($('[data-isles]'), s.isles.map((r) => [isleOf[r.k] || r.k, r.n]), '還沒有人點。');
  bars($('[data-misses]'), s.misses.map((r) => [r.k, r.n]), '沒有。');
  const zero = { view: 0, out: 0, save: 0, seen: 0, went: 0 }, ids = [...new Set([...SITES.filter((x) => !x.off).map((x) => x.id), ...Object.keys(s.sites)])];
  $('[data-sites]').replaceChildren(...ids.map((id) => [id, s.sites[id] || zero]).sort((a, b) => b[1].out - a[1].out || b[1].view - a[1].view)
    .map(([id, n]) => h('tr', {}, h('th', { scope: 'row' }, nameOf[id] || id), ...[n.view, n.out, n.seen ? `${Math.round((n.went / n.seen) * 100)}%` : '－', n.save].map((x) => h('td', {}, x.toLocaleString())))));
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
function list(t) {
  const fill = (sel, items, none) => $(sel).replaceChildren(...(items.length ? items : [h('li', { class: 'none' }, none)]));
  const order = { pending: 0, approved: 1, rejected: 2 };
  const left = t.recs.filter((r) => r.state === 'pending');
  fill('[data-recs]', [...(left.length > 10 ? [restItem(left)] : []), ...[...t.recs].sort((a, b) => order[a.state] - order[b.state] || a.created_at - b.created_at).map(recItem)], '沒有新的推薦。');
  fill('[data-reports]', t.reports.map((r) => siteItem('reports', r, r.items.flatMap((x) => [h('small', {}, `${when(x.created_at)}・${WHYS[x.why] || x.why}`), x.note && h('q', {}, x.note)]).filter(Boolean))), '沒有回報。');
  fill('[data-broken]', t.broken.map((r) => siteItem('broken', r, [h('small', {}, `連續 ${r.days} 天打不開（${r.code === 'unreachable' ? '連不上' : r.code}）`)])), '每個站都打得開。每天早上檢查一次。');
  const n = { recs: left.length, reports: t.reports.filter((r) => !r.act).length, broken: t.broken.filter((r) => !r.act).length };
  $('[data-counts]').replaceChildren(...[['recs', '推薦等你看'], ['reports', '回報等你看'], ['broken', '打不開的站']].map(([k, v]) => h('a', { href: '#' + k }, h('span', { class: 'd' }, n[k]), h('b', {}, v))));
}
load('today');
guard(async () => list(await call('todo')));
