import test from 'node:test';
import assert from 'node:assert/strict';
import { ISLES, SITES, TAGS } from '../src/shared/data.js';
import { EVENTS_PER_DAY, PER_IP, makeApi } from '../src/server/api.js';
import { DAY } from '../src/server/http.js';
import { overDay, tooMany, who } from '../src/server/limit.js';
import { fakeD1 } from './d1.mjs';

const O = 'https://knowtopia.csiesheep.com', T0 = Date.UTC(2026, 11, 26, 4);
function setup(sites = SITES, over) {
  const db = fakeD1(), clock = { t: T0 };
  const api = makeApi({ db, sites, isles: ISLES.map((i) => i.slug), slugs: TAGS.map((t) => t.slug), tagNames: TAGS.map((t) => t.name), now: () => clock.t, over });
  const person = () => {
    const jar = {};
    return async (method, path, body, headers = {}) => {
      const r = await api(new Request(O + path, { method, body: body && JSON.stringify(body), headers: { origin: O, cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; '), ...headers } }));
      const set = r.headers.get('set-cookie');
      if (set) { const [, k, v] = set.match(/^(\w+)=([^;]*)/); if (/Max-Age=0;/.test(set)) delete jar[k]; else jar[k] = v; }
      return { status: r.status, set, jar, ...(r.status === 204 ? {} : await r.json()) };
    };
  };
  return { db, clock, person };
}
const rec = (url, more) => ['POST', '/api/recs', { url, ...more }];

test('別的網域送來的不收', async () => {
  const go = setup().person();
  assert.equal((await go('POST', '/api/recs', { url: 'https://a.com' }, { origin: 'https://evil.com' })).status, 403);
  assert.equal((await go('GET', '/api/nothing')).status, 404);
});
test('推薦：存起來，自己看得到，別人看不到', async () => {
  const { db, person } = setup(), a = person(), b = person();
  const r = await a(...rec('https://www.example.com/bridges/?utm_source=threads', { note: ' 橋怎麼蓋 \u202e', tags: ['科普', '亂寫'], mine: true }));
  assert.deepEqual([r.status, r.rec.state], [201, 'pending']);
  const [row] = db.rows('SELECT * FROM recs');
  assert.deepEqual([row.url_norm, row.note, row.tags, row.mine], ['example.com/bridges', '橋怎麼蓋', '["科普"]', 1]);
  assert.match(r.set, /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!JSON.stringify(db.rows('SELECT * FROM recs')).includes(r.jar.kt_uid), '資料庫裡不能有原本的裝置代號');
  assert.equal((await a('GET', '/api/recs')).recs.length, 1);
  assert.equal((await b('GET', '/api/recs')).recs.length, 0);
});
test('已經收錄的，直接說是哪一個站，舊網址和 www 也認得', async () => {
  const { db, person } = setup(), go = person();
  for (const u of ['https://3dwiki.csiesheep.com/?fbclid=1', 'http://www.knowtopia.csiesheep.com/3dwiki']) {
    const r = await go(...rec(u));
    assert.deepEqual([r.status, r.error, r.site], [409, 'listed', '3dwiki'], u);
  }
  assert.equal(db.rows('SELECT * FROM recs').length, 0);
});
test('不能用的網址、太長的說明不收', async () => {
  const go = setup().person();
  for (const u of ['', 'abc', 'javascript:alert(1)', 'http://192.168.0.1/', 'http://localhost:3000']) assert.equal((await go(...rec(u))).error, 'bad_url', u);
  assert.equal((await go(...rec('https://a.com', { note: '字'.repeat(141) }))).error, 'note_too_long');
  assert.equal((await go(...rec('https://a.com', { note: '😀'.repeat(140) }))).status, 201);
  assert.equal((await go('POST', '/api/recs', { url: 'https://b.com', x: 'x'.repeat(5000) })).status, 413);
});
test('同一台同一個網址只存一筆；一天最多五個，隔天可以再推薦', async () => {
  const { db, clock, person } = setup(), go = person();
  for (let i = 0; i < 5; i++) assert.equal((await go(...rec(`https://a${i}.com`))).status, 201);
  assert.deepEqual([(await go(...rec('https://a1.com/'))).again, db.rows('SELECT * FROM recs').length], [true, 5]);
  assert.equal((await go(...rec('https://a9.com'))).status, 429);
  clock.t += DAY + 1;
  assert.equal((await go(...rec('https://a9.com'))).status, 201);
});
test('推薦的人看到的狀態：審核中、準備上架、已上架、沒有上架和原因', async () => {
  const added = { ...SITES[0], id: 'kana', name: '假名', url: 'https://listed.com/', oldUrls: undefined };
  const { db, person } = setup([...SITES, added, { ...added, id: 'gone', url: 'https://gone.com/', off: true }]), go = person();
  for (const h of ['wait', 'soon', 'no']) await go(...rec(`https://${h}.com`));
  db.rows("UPDATE recs SET state='approved', decided_at=1 WHERE url_norm='soon.com'");
  db.rows("UPDATE recs SET state='rejected', reason='login', decided_at=2 WHERE url_norm='no.com'");
  // 網站更新後，資料裡已經有的
  db.rows("INSERT INTO recs (id,u,url,url_norm,state,created_at) SELECT 'x1',u,'https://listed.com','listed.com','approved',1 FROM recs LIMIT 1");
  db.rows("INSERT INTO recs (id,u,url,url_norm,state,created_at,done_at) SELECT 'x2',u,'https://gone.com','gone.com','approved',1,2 FROM recs LIMIT 1");
  const by = Object.fromEntries((await go('GET', '/api/recs')).recs.map((r) => [new URL(r.url).hostname, r]));
  assert.equal(by['wait.com'].state, 'pending');
  assert.equal(by['soon.com'].state, 'approved');
  assert.deepEqual([by['no.com'].state, by['no.com'].reason], ['rejected', 'login']);
  assert.deepEqual([by['listed.com'].state, by['listed.com'].site], ['listed', 'kana']);
  assert.equal(by['gone.com'].state, 'off');
  // 下架過的站再推薦一次，看到的是這一次的狀態
  const other = person();
  assert.equal((await other(...rec('https://gone.com/'))).rec.state, 'pending');
  db.rows("UPDATE recs SET state='rejected', reason='owner', decided_at=3 WHERE url_norm='gone.com' AND done_at IS NULL");
  assert.deepEqual((await other('GET', '/api/recs')).recs.map((r) => [r.state, r.reason]), [['rejected', 'owner']]);
});
test('已經按了上架的網址，別人再推薦就照那個決定', async () => {
  const { db, person } = setup();
  await person()(...rec('https://x.com'));
  db.rows("UPDATE recs SET state='approved', main='科普', subs='[]', decided_at=5");
  assert.equal((await person()(...rec('https://x.com/'))).rec.state, 'approved');
  assert.deepEqual(db.rows('SELECT DISTINCT state, main, subs, decided_at FROM recs'), [{ state: 'approved', main: '科普', subs: '[]', decided_at: 5 }]);
});
test('同一個 IP 換再多裝置代號，一天也只收這麼多', async () => {
  const kept = new Map(), cache = { match: async (k) => kept.get(k)?.clone(), put: async (k, r) => { kept.set(k, r); } };
  let ip = '1.2.3.4', day = T0;
  const { db, person } = setup(SITES, (request, bucket, n) => overDay(cache, ip, bucket, n, PER_IP[bucket], day));
  const send = async (i) => (await person()(...rec(`https://a${i}.com`))).status;
  for (let i = 0; i < PER_IP.recs; i++) assert.equal(await send(i), 201);
  assert.equal(await send('x'), 429);
  assert.equal(db.rows('SELECT COUNT(*) AS n FROM recs')[0].n, PER_IP.recs);
  assert.equal((await person()('POST', '/api/reports', { site: 'usanp', why: 'wrong' })).status, 201, '推薦和回報分開算');
  ip = '5.6.7.8'; assert.equal(await send('y'), 201);
  ip = '1.2.3.4'; day += DAY; assert.equal(await send('z'), 201);
  assert.ok(![...kept.keys()].join().includes('1.2.3.4'), '不留原本的 IP');
  assert.equal(await overDay({ match: async () => { throw new Error('壞了'); } }, ip, 'recs', 1, 1), false, '快取壞掉時照常收');
});
test('IPv6 同一戶算同一個', () => {
  assert.equal(who('2001:db8:1:2:3:4:5:6'), who('2001:db8:1:2::9'));
  assert.notEqual(who('2001:db8:1:2::9'), who('2001:db8:1:3::9'));
  assert.equal(who('2001:db8::1'), '2001:db8:0:0');
  assert.equal(who('1.2.3.4'), '1.2.3.4');
});
test('回報：同樣的不重複存，不認得的站不收', async () => {
  const { db, person } = setup(), go = person();
  assert.equal((await go('POST', '/api/reports', { site: 'usanp', why: 'wrong', note: '名字打錯' })).status, 201);
  assert.equal((await go('POST', '/api/reports', { site: 'usanp', why: 'wrong', note: '名字打錯' })).status, 200);
  assert.equal((await go('POST', '/api/reports', { site: 'nope', why: 'wrong' })).status, 400);
  assert.equal((await go('POST', '/api/reports', { site: 'usanp', why: 'toString' })).status, 400);
  assert.equal(db.rows('SELECT * FROM reports').length, 1);
});
test('書籤備份：寫得進 cookie、讀得回來，刪光就清掉，不進資料庫', async () => {
  const go = setup().person();
  await go('PUT', '/api/saved', { ids: ['usanp', 'fortune', '<x>', 3, 'usanp'] });
  assert.deepEqual((await go('GET', '/api/saved')).ids, ['usanp', 'fortune']);
  await go('PUT', '/api/saved', { ids: Array.from({ length: 900 }, (_, i) => `site-${i}`) });
  const { ids } = await go('GET', '/api/saved');
  assert.ok(ids.join('.').length <= 3600 && ids.at(-1) === 'site-899', '太長時留新的');
  await go('PUT', '/api/saved', { play: 'eyJhIjoxfQ' }); assert.equal((await go('GET', '/api/saved')).play, 'eyJhIjoxfQ', '貼紙和小動物的備份，不影響書籤'); assert.ok((await go('GET', '/api/saved')).ids.length > 9);
  await go('PUT', '/api/saved', { ids: [] });
  assert.deepEqual((await go('GET', '/api/saved')).ids, []);
});
test('事件：不認得的略過，日期用台灣時間', async () => {
  const { db, clock, person } = setup(), go = person();
  clock.t = Date.UTC(2026, 11, 26, 17); // 台灣 12/27 凌晨一點
  const r = await go('POST', '/api/events', { dev: 'desktop', ref: 'threads', events: [{ t: 'visit' }, { t: 'view', k: 'usanp' }, { t: 'view', k: 'nope' }, { t: 'isle', k: 'travel' }, { t: 'miss', k: ' 量子 ' }, { t: 'hack' }, null] });
  assert.equal(r.status, 204);
  assert.deepEqual(db.rows('SELECT t, k, ref, dev, day FROM events'), [
    { t: 'visit', k: null, ref: 'threads', dev: 'desktop', day: '2026-12-27' }, { t: 'view', k: 'usanp', ref: null, dev: 'desktop', day: '2026-12-27' },
    { t: 'isle', k: 'travel', ref: null, dev: 'desktop', day: '2026-12-27' }, { t: 'miss', k: '量子', ref: null, dev: 'desktop', day: '2026-12-27' }]);
});
test('Bing 和 Yahoo 分開記，不認得的來源算其他', async () => {
  const { db, person } = setup();
  for (const ref of ['bing', 'yahoo', 'google', 'duckduckgo']) await person()('POST', '/api/events', { dev: 'mobile', ref, events: [{ t: 'visit', k: 'home' }] });
  assert.deepEqual(db.rows('SELECT ref FROM events ORDER BY id').map((r) => r.ref), ['bing', 'yahoo', 'google', 'other']);
});
test('進站記下從哪一頁、哪篇貼文；我的島只記做了哪一種事', async () => {
  const { db, person } = setup(), go = person();
  const page = (k) => ({ t: 'visit', k });
  await go('POST', '/api/events', { events: [page('home'), page('my'), page('tag:english'), page('site:usanp'), page('site:nope'), page('tag:nope'), page('<b>'), page({}), page()] });
  assert.deepEqual(db.rows('SELECT k FROM events').map((r) => r.k), ['home', 'my', 'tag:english', 'site:usanp', 'other', 'other', 'other', null, null]);
  await go('POST', '/api/events', { events: [{ t: 'src', k: 'threads-1228' }, { t: 'src', k: 'Bad Tag' }, { t: 'src' }, { t: 'src', k: 'x'.repeat(33) }, { t: 'mine', k: 'pet' }, { t: 'mine', k: '小白' }, { t: 'home', k: 'p:fox+s:baby+t:tent' }, { t: 'home', k: 'p:fox+n:小白' }, { t: 'home', k: 'p:fox+p:fox' }, { t: 'home', k: 'p:constructor' }, { t: 'home', k: '' }, { t: 'home' }] });
  assert.deepEqual(db.rows("SELECT t, k FROM events WHERE t <> 'visit'"), [{ t: 'src', k: 'threads-1228' }, { t: 'mine', k: 'pet' }, { t: 'home', k: 'p:fox+s:baby+t:tent' }]);
});
test('一天的事件超過上限就不再存，隔天重新算', async () => {
  const { db, clock, person } = setup(), go = person(), send = () => go('POST', '/api/events', { events: [{ t: 'visit' }] });
  db.rows("INSERT INTO events (id,u,t,dev,day,at) VALUES (7,'u','visit','mobile','2026-12-25',1)");
  await send();
  db.rows(`INSERT INTO events (id,u,t,dev,day,at) VALUES (${8 + EVENTS_PER_DAY},'u','visit','mobile','2026-12-26',1)`);
  const n = () => db.rows('SELECT COUNT(*) AS n FROM events')[0].n, before = n();
  assert.equal((await send()).status, 204);
  assert.equal(n(), before);
  clock.t += DAY;
  await send();
  assert.equal(n(), before + 1);
});
test('同一個 IP 太頻繁會被擋，十分鐘後恢復', async () => {
  for (let i = 0; i < 3; i++) assert.equal(await tooMany('1.2.3.4', 'x', 3, 1000), false);
  assert.equal(await tooMany('1.2.3.4', 'x', 3, 1000), true);
  assert.equal(await tooMany('1.2.3.5', 'x', 3, 1000), false);
  assert.equal(await tooMany('1.2.3.4', 'x', 3, 700000), false);
});
