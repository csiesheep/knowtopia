import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITES } from '../src/shared/data.js';
import { makeAdmin } from '../src/server/admin.js';
import { KEEP_DAYS, PER_RUN, checkLinks } from '../src/server/check.js';
import { DAY, twDay } from '../src/server/http.js';
import { stats } from '../src/server/stats.js';
import { fakeD1 } from './d1.mjs';

const O = 'https://hub-monitor.csiesheep.com', T = Date.UTC(2026, 11, 26, 4);
function setup({ sites = SITES, ok = true } = {}) {
  const db = fakeD1(), api = makeAdmin({ db, sites, authed: async () => ok, now: () => T });
  const go = async (method, path, body, origin = O) => { const r = await api(new Request(`${O}/knowtopia/api/${path}`, { method, body: body && JSON.stringify(body), headers: { origin } })); return { status: r.status, ...(await r.json()) }; };
  const rec = (id, u, url, more = {}) => { const r = { note: null, tags: '[]', mine: 0, state: 'pending', at: T - 1000, reason: null, ...more }; db.rows('INSERT INTO recs (id,u,url,url_norm,note,tags,mine,state,reason,created_at,decided_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', id, u, 'https://' + url, url, r.note, r.tags, r.mine, r.state, r.reason, r.at, r.state === 'pending' ? null : r.at); };
  const report = (id, site, at = T, why = 'wrong') => db.rows('INSERT INTO reports (id,u,site,why,note,created_at) VALUES (?,?,?,?,?,?)', id, 'u', site, why, 'n' + id, at);
  return { db, go, rec, report };
}

test('沒登入什麼都看不到、改不了', async () => {
  const { db, go, rec } = setup({ ok: false });
  rec('1', 'a', 'x.com');
  for (const [m, p, b] of [['GET', 'stats'], ['GET', 'todo'], ['POST', 'recs', { url_norm: 'x.com', act: 'approve', main: '科普' }]]) assert.equal((await go(m, p, b)).status, 401);
  assert.equal(db.rows('SELECT state FROM recs')[0].state, 'pending');
});
test('兩個人推薦同一個網址算一件，按一次兩個都變', async () => {
  const { db, go, rec } = setup();
  rec('1', 'a', 'x.com', { note: '好看', tags: '["科普"]', at: T - 2000 }); rec('2', 'b', 'x.com', { mine: 1, tags: '["中文"]' });
  const { recs } = await go('GET', 'todo');
  assert.equal(recs.length, 1);
  assert.deepEqual([recs[0].people, recs[0].mine, recs[0].notes, recs[0].tags], [2, true, ['好看'], ['科普', '中文']]);
  const after = await go('POST', 'recs', { url_norm: 'x.com', act: 'approve', main: ' 數學 ', subs: ['幾何', '幾何'] });
  assert.deepEqual([after.recs[0].state, after.recs[0].main, after.recs[0].subs], ['approved', '數學', ['幾何']], '還沒有的島也收得進來');
  assert.deepEqual(db.rows('SELECT state FROM recs').map((r) => r.state), ['approved', 'approved']);
  assert.equal((await go('POST', 'recs', { url_norm: 'x.com', act: 'reset' })).recs[0].state, 'pending');
  assert.equal((await go('POST', 'recs', { url_norm: 'x.com', act: 'reject', reason: 'login' })).recs[0].reason, 'login');
});
test('不完整的決定、別的網域送來的不收', async () => {
  const { go, rec } = setup();
  rec('1', 'a', 'x.com');
  for (const b of [{ act: 'approve' }, { act: 'approve', main: '字'.repeat(13) }, { act: 'approve', main: '科普', subs: ['字'.repeat(13)] }, { act: 'reject' }, { act: 'reject', reason: 'constructor' }, { act: 'x' }]) assert.equal((await go('POST', 'recs', { url_norm: 'x.com', ...b })).status, 400, JSON.stringify(b));
  assert.equal((await go('POST', 'recs', { url_norm: 'x.com', act: 'reject', reason: 'login' }, 'https://evil.com')).status, 403);
});
test('已經在網站上的推薦不再出現；沒上架過又有人推薦會再出現並註明', async () => {
  const { go, rec } = setup();
  rec('1', 'a', 'knowtopia.csiesheep.com/usanp', { state: 'approved' });
  rec('2', 'a', 'old.com', { state: 'rejected', reason: 'dead', at: T - 60 * DAY }); rec('3', 'b', 'old.com');
  rec('4', 'a', 'long-ago.com', { state: 'rejected', reason: 'dead', at: T - 60 * DAY });
  const { recs } = await go('GET', 'todo');
  assert.deepEqual(recs.map((r) => [r.url_norm, r.state, r.before, r.reason]), [['old.com', 'pending', true, 'dead']]);
});
test('上架過的推薦會結案，之後下架也不會跑回清單', async () => {
  const site = { ...SITES[0], id: 'kana', url: 'https://kana.com/', oldUrls: ['https://old-kana.com/'] }, fake = async () => new Response('');
  const before = setup({ sites: [...SITES, site] });
  before.rec('1', 'a', 'kana.com', { state: 'approved' }); before.rec('2', 'b', 'old-kana.com'); before.rec('3', 'c', 'x.com', { state: 'approved' });
  await checkLinks(before.db, [...SITES, site], { fetch: fake, now: T });
  assert.deepEqual(before.db.rows('SELECT id, state, done_at FROM recs ORDER BY id').map((r) => [r.id, r.state, r.done_at]), [['1', 'approved', T], ['2', 'approved', T], ['3', 'approved', null]]);
  const api = makeAdmin({ db: before.db, sites: [...SITES, { ...site, off: true }], authed: async () => true, now: () => T });
  const todo = async () => (await (await api(new Request(`${O}/knowtopia/api/todo`))).json()).recs.map((r) => [r.url_norm, r.state, r.removed]);
  assert.deepEqual(await todo(), [['x.com', 'approved', false]]);
  before.rec('4', 'd', 'kana.com');
  assert.deepEqual(await todo(), [['kana.com', 'pending', true], ['x.com', 'approved', false]].sort((a, b) => (a[1] === 'approved' ? -1 : 1)), '有人再推薦才出現，並註明下架過');
});
test('推薦很多時，還沒看的和新的優先；可以一次處理', async () => {
  const { db, go, rec } = setup();
  for (let i = 0; i < 520; i++) rec('a' + i, 'u' + i, `done${i}.com`, { state: 'approved', at: T - 9000 + i });
  rec('new', 'z', 'new.com', { at: T });
  let { recs } = await go('GET', 'todo');
  assert.ok(recs.some((r) => r.url_norm === 'new.com'));
  for (let i = 0; i < 510; i++) rec('b' + i, 'v' + i, `junk${i}.com/${'長'.repeat(100)}`, { at: T - 5000 + i });
  ({ recs } = await go('GET', 'todo'));
  assert.ok(recs.some((r) => r.url_norm === 'new.com'), '最新的不會被擠掉');
  const junk = recs.filter((r) => r.state === 'pending' && r.url_norm !== 'new.com').map((r) => r.url_norm);
  assert.ok(junk.length > 400);
  await go('POST', 'recs', { url_norms: junk, act: 'reject', reason: 'other' });
  assert.equal(db.rows("SELECT COUNT(*) AS n FROM recs WHERE state='rejected'")[0].n, junk.length);
  assert.equal(db.rows("SELECT state FROM recs WHERE id='new'")[0].state, 'pending');
  assert.equal((await go('POST', 'recs', { url_norms: [], act: 'reject', reason: 'other' })).status, 400);
});
test('已經下架的站，回報和打不開都不用再處理', async () => {
  const { db, go, report } = setup({ sites: SITES.map((s) => (s.id === 'usanp' ? { ...s, off: true } : s)) });
  report('1', 'usanp'); report('2', 'fortune');
  for (const s of ['usanp', 'fortune']) db.rows("INSERT INTO health (site,fails,code,day) VALUES (?,3,'404','2026-12-26')", s);
  const t = await go('GET', 'todo');
  assert.deepEqual([t.reports.map((r) => r.site), t.broken.map((r) => r.site)], [['fortune'], ['fortune']]);
});
test('回報：下架留在清單等更新，不用處理就消失，有新的回報再出現', async () => {
  const { db, go, report } = setup();
  report('1', 'usanp', T - 5); report('2', 'usanp', T - 4); report('3', 'fortune', T - 3);
  let r = await go('GET', 'todo');
  assert.deepEqual(r.reports.map((x) => [x.site, x.items.length, x.act]), [['usanp', 2, null], ['fortune', 1, null]]);
  r = await go('POST', 'reports', { site: 'usanp', act: 'off', note: '作者說不要' });
  assert.deepEqual([r.reports[0].act, r.reports[0].note], ['off', '作者說不要']);
  r = await go('POST', 'reports', { site: 'fortune', act: 'none' });
  assert.deepEqual(r.reports.map((x) => x.site), ['usanp']);
  report('4', 'fortune', T); report('5', 'usanp', T);
  r = await go('GET', 'todo');
  assert.deepEqual(r.reports.map((x) => [x.site, x.act]), [['usanp', null], ['fortune', null]]);
  assert.equal(db.rows("SELECT COUNT(*) AS n FROM reports WHERE site='fortune' AND done_at IS NULL")[0].n, 1);
});
test('連續兩天打不開才列；擋機器人不算；恢復就清掉', async () => {
  const { db, go } = setup();
  const reply = { usanp: 404, fortune: 403, '3dwiki': 503, 'stroke-dino': 200, 'vowel-forest': 429, 'little-poet': 0 }, sites = SITES.filter((x) => x.id in reply);
  const calls = [], fake = async (u) => { const s = sites.find((x) => x.url === u); calls.push(s.id); if (!reply[s.id]) throw new Error('dns'); return new Response('x', { status: reply[s.id] }); };
  const day = (n) => checkLinks(db, sites, { fetch: fake, now: T + n * DAY });
  assert.deepEqual(await day(0), { usanp: '404', fortune: null, '3dwiki': '503', 'vowel-forest': null, 'stroke-dino': null, 'little-poet': 'unreachable' });
  await day(0);
  assert.equal(calls.length, sites.length, '同一天不重查，也不會多算一天');
  assert.deepEqual((await go('GET', 'todo')).broken, []);
  await day(1);
  assert.deepEqual((await go('GET', 'todo')).broken.map((b) => [b.site, b.days, b.code]), [['usanp', 2, '404'], ['3dwiki', 2, '503'], ['little-poet', 2, 'unreachable']]);
  await go('POST', 'broken', { site: 'usanp', act: 'none' });
  assert.equal((await go('POST', 'broken', { site: '3dwiki', act: 'fix', note: '換網址' })).broken.find((b) => b.site === '3dwiki').act, 'fix');
  await day(2);
  assert.ok(!(await go('GET', 'todo')).broken.some((b) => b.site === 'usanp'), '說了不用處理就不再煩');
  reply.usanp = 200; await day(3); reply.usanp = 404; await day(4); await day(5);
  assert.ok((await go('GET', 'todo')).broken.some((b) => b.site === 'usanp'), '恢復之後又壞，會再出現');
});
test('站很多時分批查，最久沒查的先查', async () => {
  const { db } = setup(), many = Array.from({ length: 60 }, (_, i) => ({ id: 's' + i, url: `https://s${i}.com/` })), go = () => checkLinks(db, many, { fetch: async () => new Response(''), now: T });
  const seen = [Object.keys(await go()), Object.keys(await go()), Object.keys(await go())];
  assert.deepEqual(seen.map((x) => x.length), [PER_RUN, PER_RUN, 10]);
  assert.equal(new Set(seen.flat()).size, 60);
});
test('每日檢查一天的次數，夠把上架的站都看一遍', () => {
  const minutes = readFileSync(new URL('../admin/wrangler.jsonc', import.meta.url), 'utf8').match(/"crons": \["([\d,]+) \d+ \* \* \*"\]/)[1].split(',');
  assert.ok(minutes.length * PER_RUN >= SITES.filter((s) => !s.off).length, `${minutes.length} 次 × ${PER_RUN} 個不夠，admin/wrangler.jsonc 的 crons 要加`);
});
test('太舊的事件會刪掉', async () => {
  const { db } = setup();
  for (const n of [0, KEEP_DAYS, KEEP_DAYS + 1]) db.rows("INSERT INTO events (u,t,dev,day,at) VALUES ('u','visit','mobile',?,1)", twDay(T - n * DAY));
  await checkLinks(db, [], { now: T });
  assert.equal(db.rows('SELECT COUNT(*) AS n FROM events')[0].n, 2);
});
/** 記一筆：u 誰、back 幾天前、h 台灣時間幾點、t 做什麼。 */
const logger = (db, base = T) => (u, back, h, t, k = null, dev = 'mobile', ref = t === 'visit' ? 'direct' : null) => {
  const day = twDay(base - back * DAY);
  db.rows('INSERT INTO events (u,t,k,ref,dev,day,at) VALUES (?,?,?,?,?,?,?)', u, t, k, ref, dev, day, Date.parse(day + 'T00:00:00+08:00') + h * 3600e3);
};
test('統計的每個數字，跟手算的一樣', async () => {
  const { db, go } = setup(), e = logger(db); // 現在是 12/26 中午 12 點
  // 甲：今天早上從 Threads 的貼文來，看兩個站、點出去一個、加書籤；五天前也來過（從 LINE）
  e('a', 5, 9, 'visit', null, 'mobile', 'line'); e('a', 0, 8, 'visit', 'site:usanp', 'mobile', 'threads'); e('a', 0, 8, 'src', 'threads-1226'); e('a', 0, 8, 'view', 'usanp'); e('a', 0, 8, 'out', 'usanp'); e('a', 0, 8, 'view', 'fortune'); e('a', 0, 8, 'save', 'usanp'); e('a', 0, 8, 'isle', 'travel'); e('a', 0, 9, 'isle', 'travel');
  // 乙：昨天早上，電腦直接來，搜了沒有，也從卡片直接打開兩個站，沒看介紹；今天又來，照顧小動物
  e('b', 1, 10, 'visit', 'home', 'desktop'); e('b', 1, 10, 'out', 'usanp', 'desktop'); e('b', 1, 10, 'out', '3dwiki', 'desktop'); e('b', 1, 10, 'miss', '量子', 'desktop'); e('b', 1, 10, 'miss', '量子', 'desktop');
  e('b', 0, 10, 'visit', 'my', 'desktop'); e('b', 0, 10, 'mine', 'open', 'desktop'); e('b', 0, 10, 'mine', 'pet', 'desktop');
  // 丙：十天前來過，今天沒有
  e('c', 10, 9, 'visit', null, 'mobile', 'google'); e('c', 10, 9, 'out', 'usanp');
  // 丁、戊：疑似機器人（電腦、直接、什麼都沒做；只看一頁介紹、打開「我的」）
  e('d', 0, 1, 'visit', null, 'desktop'); e('d', 0, 1, 'mine', 'open', 'desktop'); e('e', 2, 1, 'visit', null, 'desktop'); e('e', 2, 1, 'view', 'usanp', 'desktop');
  // 己：電腦直接來，看了兩頁介紹，是人。庚：昨天晚上才來，今天中午還不能拿來比
  e('f', 0, 11, 'visit', 'home', 'desktop'); e('f', 0, 11, 'view', 'usanp', 'desktop'); e('f', 0, 11, 'view', '3dwiki', 'desktop');
  e('g', 1, 20, 'visit', null, 'mobile', 'google');
  const day = await stats(db, { range: 'today', now: T });
  assert.deepEqual([day.people, day.fresh, day.open, day.two, day.outs, day.bots], [3, 1, 1, 0, 1, 1]);
  assert.deepEqual(day.was, { people: 1, fresh: 1, open: 1, two: 1, outs: 2 }, '跟昨天同一時間比：晚上才來的庚不算');
  assert.deepEqual(day.back, { base: 2, back: 1 }, '昨天第一次來的乙、庚，今天乙回來了');
  assert.deepEqual([day.line.cells, day.line.at, day.line.now], [24, 12, [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 3]]);
  assert.deepEqual([day.line.was[9], day.line.was[10], day.line.was[20], day.line.was[23]], [0, 1, 2, 2], '昨天畫一整天');
  assert.deepEqual(day.refs, [{ ref: 'direct', dev: 'desktop', n: 2, open: 0, was: 1 }, { ref: 'threads', dev: 'mobile', n: 1, open: 1, was: 0 }]);
  assert.deepEqual(day.pages, [{ k: 'home', n: 1, open: 0 }, { k: 'my', n: 1, open: 0 }, { k: 'site:usanp', n: 1, open: 1 }]);
  assert.deepEqual([day.srcs, day.mine.did], [[{ k: 'threads-1226', n: 1, open: 1 }], { open: 1, pet: 1 }]);
  assert.deepEqual(day.isles, [{ k: 'travel', n: 1 }], '同一個人點兩次算一個人');
  const w = await stats(db, { range: '7d', now: T });
  assert.deepEqual([w.people, w.fresh, w.open, w.two, w.outs, w.bots], [4, 4, 2, 1, 3, 2]);
  assert.deepEqual([w.was, w.line.was], [null, null], '前 7 天只有一半有紀錄，不比');
  assert.deepEqual(w.back, { base: 3, back: 1 });
  assert.deepEqual([w.line.now, w.line.at], [[0, 1, 1, 1, 1, 3, 4], 6.5]);
  assert.deepEqual(w.refs.map((r) => [r.ref, r.dev, r.n, r.open, r.was]), [['direct', 'desktop', 2, 1, null], ['google', 'mobile', 1, 0, null], ['line', 'mobile', 1, 1, null]], '一個人只算第一次的來源');
  assert.deepEqual(w.sites, { usanp: { view: 2, out: 2, save: 1, seen: 2, went: 1 }, fortune: { view: 1, out: 0, save: 0, seen: 1, went: 0 }, '3dwiki': { view: 1, out: 1, save: 0, seen: 1, went: 0 } }, '沒看介紹就點出去的，算進點出去，不算進比例');
  assert.deepEqual(w.misses, [{ k: '量子', n: 1 }]);
  assert.deepEqual(w.daily.map((d) => d.n), [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 2, 3]);
  assert.deepEqual([w.daily[0].day, w.daily[13].day], ['2026-12-13', '2026-12-26']);
  const month = await go('GET', 'stats?range=30d');
  assert.deepEqual([month.people, month.outs, month.refs.reduce((n, r) => n + r.n, 0), month.daily.length], [5, 4, 5, 30]);
  assert.equal((await go('GET', 'stats?range=toString')).status, 400);
});
test('7 天跟前 7 天比，只算到同一個時刻', async () => {
  const { db } = setup(), e = logger(db);
  e('old', 13, 0, 'visit'); e('x', 7, 11, 'visit'); e('late', 7, 13, 'visit'); e('x', 0, 9, 'visit'); e('new', 3, 9, 'visit');
  const w = await stats(db, { range: '7d', now: T });
  assert.deepEqual([w.people, w.fresh, w.was.people, w.was.fresh], [2, 1, 2, 2], '剛好 7 天前中午以後才來的不算');
  assert.deepEqual([w.line.was.length, w.line.was.at(-1)], [7, 3], '圖上畫完整的前 7 天');
});
test('我的島：做了什麼、養了什麼、玩的人隔天會不會回來', async () => {
  const { db } = setup(), e = logger(db);
  e('z', 6, 9, 'visit'); e('z', 6, 9, 'mine', 'open'); // 六天前開始記，那天第一次來的不算進「會不會回來」
  e('a', 3, 9, 'visit'); e('a', 3, 9, 'mine', 'egg'); e('a', 3, 9, 'home', 'p:fox+s:egg+t:palm'); e('a', 2, 9, 'mine', 'pet'); e('a', 2, 9, 'home', 'p:fox+s:baby+t:palm+t:tent');
  e('b', 1, 9, 'visit'); e('b', 1, 9, 'mine', 'pet'); e('b', 1, 9, 'home', 'p:fox+p:cat+s:big+t:tent'); e('b', 0, 9, 'visit'); e('b', 0, 9, 'mine', 'pet'); e('b', 0, 9, 'mine', 'photo');
  e('c', 1, 9, 'visit'); e('c', 1, 9, 'mine', 'open'); e('d', 1, 13, 'visit'); e('d', 1, 13, 'mine', 'pet'); // 打開「我的」不算玩；昨天下午的不能跟今天中午比
  const w = (await stats(db, { range: '7d', now: T })).mine, day = (await stats(db, { range: 'today', now: T })).mine;
  assert.deepEqual(w.did, { egg: 1, open: 2, pet: 3, photo: 1 });
  assert.deepEqual(w.pets, [{ k: 'fox', n: 2 }, { k: 'cat', n: 1 }], '每個人只看最後一次的樣子');
  assert.deepEqual([w.sizes.sort((a, b) => (a.k < b.k ? -1 : 1)), w.things], [[{ k: 'baby', n: 1 }, { k: 'big', n: 1 }], [{ k: 'tent', n: 2 }, { k: 'palm', n: 1 }]]);
  assert.deepEqual(w.stay, { played: { base: 3, back: 2 }, not: { base: 1, back: 0 } });
  assert.deepEqual([w.was, day.did, day.was], [null, { pet: 1, photo: 1 }, { open: 1, pet: 1 }]);
  assert.deepEqual(day.stay, { played: { base: 2, back: 1 }, not: { base: 1, back: 0 } });
});
test('還沒有任何資料時，統計是零', async () => {
  const w = await stats(fakeD1(), { range: '7d', now: T });
  assert.deepEqual([w.people, w.bots, w.outs, w.was, w.back, w.refs, w.sites, w.mine.did, w.mine.pets, w.daily.length], [0, 0, 0, null, { base: 0, back: 0 }, [], {}, {}, [], 14]);
});
