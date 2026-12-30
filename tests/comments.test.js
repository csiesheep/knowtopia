import test from 'node:test';
import assert from 'node:assert/strict';
import { ISLES, SITES, TAGS } from '../src/shared/data.js';
import { makeAdmin } from '../src/server/admin.js';
import { makeApi } from '../src/server/api.js';
import { KEEP_DAYS, checkLinks } from '../src/server/check.js';
import { ALL_COMMENTS_PER_DAY, COMMENTS_PER_DAY, FLAGS_PER_DAY } from '../src/server/comments.js';
import { DAY } from '../src/server/http.js';
import { problem, tidy } from '../src/server/wording.js';
import { site as sitePage } from '../src/site/pages.js';
import { viewer } from '../src/site/render.js';
import { fakeD1 } from './d1.mjs';

const O = 'https://knowtopia.csiesheep.com', M = 'https://hub-monitor.csiesheep.com', live = SITES.filter((s) => !s.off).map((s) => s.id);
function setup({ sites = SITES, over } = {}) {
  const db = fakeD1(), clock = { t: Date.UTC(2026, 11, 30, 4) }, now = () => clock.t; // 台灣中午
  const api = makeApi({ db, sites, isles: ISLES.map((i) => i.slug), tagNames: TAGS.map((t) => t.name), now, over });
  const admin = makeAdmin({ db, sites, authed: async () => true, now });
  const person = () => {
    let cookie = '';
    const go = async (method, path, body) => {
      const r = await api(new Request(O + path, { method, body: body && JSON.stringify(body), headers: { origin: O, cookie } }));
      cookie = r.headers.get('set-cookie')?.split(';')[0] || cookie;
      return { status: r.status, ...(r.status === 204 ? {} : await r.json()) };
    };
    return { go, say: (text, site = 'usanp', pet = 'fox-big') => go('POST', '/api/comments', { site, text, pet }), see: async (site = 'usanp') => (await go('GET', '/api/comments?site=' + site)).comments, flag: (id) => go('POST', '/api/comments/flag', { id }), gone: (id) => go('POST', '/api/comments/gone', { id }) };
  };
  const owner = async (body) => { const r = await admin(new Request(`${M}/knowtopia/api/${body ? 'comments' : 'todo'}`, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { origin: M } })); return { status: r.status, ...(await r.json()) }; };
  return { db, clock, person, owner };
}

test('送出就公開：別人馬上看得到，看不出是誰寫的', async () => {
  const { person, db } = setup(), a = person(), b = person();
  const r = await a.say('  小孩很喜歡\n喵博士！ ');
  assert.deepEqual([r.status, r.comment.text, r.comment.pet, r.comment.mine], [201, '小孩很喜歡 喵博士！', 'fox-big', true]);
  const [seen] = await b.see();
  assert.deepEqual(Object.keys(seen).sort(), ['at', 'id', 'pet', 'text'], '不能多出裝置代號');
  assert.deepEqual([(await a.see())[0].mine, (await b.see('fortune')).length], [true, 0]);
  await b.say('第二則', 'usanp', 'egg'); assert.equal((await a.see()).length, 2);
  assert.equal(db.rows('SELECT u FROM comments')[0].u.length, 64, '只存雜湊');
});
test('不收的留言說得出原因，也不會存', async () => {
  const { person, db } = setup(), a = person();
  const code = async (...x) => { const r = await a.say(...x); return [r.status, r.error]; };
  assert.deepEqual(await code(''), [400, 'empty']); assert.deepEqual(await code('\u3164 \u200b'), [400, 'empty']); assert.deepEqual(await code('。。。'), [400, 'empty']); assert.deepEqual(await code({ a: 1 }), [400, 'empty']);
  assert.deepEqual(await code('字'.repeat(101)), [400, 'too_long']); assert.deepEqual(await code('來 https://a.com 看'), [400, 'contact']); assert.deepEqual(await code('白 痴 網站'), [400, 'rude']);
  assert.deepEqual(await code('好', 'nope'), [403, 'off']); assert.deepEqual(await code('好', '__proto__'), [403, 'off']);
  assert.equal(db.rows('SELECT * FROM comments').length, 0);
  assert.equal((await a.say('👍', 'usanp', '../x')).comment.pet, 'egg', '亂寫的小動物當作蛋'); assert.equal((await a.say('字'.repeat(100), 'fortune')).status, 201);
});
test('下架的站、作者不要留言的站，不能寫也看不到', async () => {
  const { person, db } = setup({ sites: SITES.map((s) => (s.id === 'usanp' ? { ...s, talk: false } : s.id === 'fortune' ? { ...s, off: true } : s)) }), a = person();
  for (const s of ['usanp', 'fortune']) { db.rows("INSERT INTO comments (id,u,site,pet,text,created_at) VALUES (?,'x',?,'egg','舊的',1)", s, s); assert.equal((await a.say('好', s)).error, 'off'); assert.deepEqual(await a.see(s), []); }
});
test('一個站一天一則，全部一天 5 則；台灣的隔天可以再寫', async () => {
  const { person, clock } = setup(), a = person();
  const first = await a.say('一'); assert.equal((await a.say('一')).comment.id, first.comment.id, '沒收到回覆又按一次，不會變兩則');
  assert.equal((await a.say('二')).error, 'again');
  for (const s of live.filter((x) => x !== 'usanp').slice(0, COMMENTS_PER_DAY - 1)) assert.equal((await a.say('好', s)).status, 201);
  assert.equal((await a.say('好', live.filter((x) => x !== 'usanp')[COMMENTS_PER_DAY])).error, 'daily_limit');
  clock.t = Date.UTC(2026, 11, 30, 16, 1); assert.equal((await a.say('二')).status, 201); // 台灣 12/31 00:01
});
test('全站一天的上限，和同一個 IP 的上限', async () => {
  const { person, db, clock } = setup(), a = person();
  for (let i = 0; i < ALL_COMMENTS_PER_DAY; i++) db.rows("INSERT INTO comments (id,u,site,pet,text,created_at) VALUES (?,?,'usanp','egg','x',?)", 'n' + i, 'u' + i, clock.t);
  assert.equal((await a.say('好')).error, 'daily_limit'); assert.equal((await a.see()).length, 100, '一次最多拿 100 則');
  assert.equal((await setup({ over: async (r, what) => what === 'comments' }).person().say('好')).error, 'daily_limit');
});
test('檢舉：馬上收起來，寫的人還看得到自己的', async () => {
  const { person, owner } = setup(), a = person(), b = person(), { comment } = await a.say('怪怪的話');
  assert.equal((await b.flag(comment.id)).status, 204);
  assert.deepEqual([(await b.see()).length, (await a.see())[0].held], [0, true]);
  const { comments } = await owner(); assert.deepEqual([comments[0].state, comments[0].flagged, comments[0].text], ['held', true, '怪怪的話']); assert.ok(!('u' in comments[0]));
  // 放回去：大家又看得到，再檢舉也不會收
  assert.equal((await owner({ id: comment.id, act: 'up' })).comments[0].kept, true); await person().flag(comment.id); assert.equal((await b.see()).length, 1);
  // 拿掉，按錯還能放回去
  assert.equal((await owner({ id: comment.id, act: 'down' })).comments[0].state, 'down'); assert.deepEqual([(await b.see()).length, (await a.see()).length], [0, 0]);
  await owner({ id: comment.id, act: 'up' }); assert.equal((await b.see()).length, 1);
  for (const bad of [{ id: 1, act: 'up' }, { id: comment.id, act: 'gone' }, {}]) assert.equal((await owner(bad)).status, 400);
});
test('一個人不能把留言全部檢舉光', async () => {
  const { person, clock } = setup(), bad = person(), ids = [];
  for (let i = 0; i <= FLAGS_PER_DAY; i++) ids.push((await person().say('好玩 ' + i)).comment.id);
  for (const id of ids.slice(0, FLAGS_PER_DAY)) assert.equal((await bad.flag(id)).status, 204);
  assert.equal((await bad.flag(ids.at(-1))).status, 429); assert.equal((await bad.see()).length, 1);
  clock.t += DAY + 1; assert.equal((await bad.flag(ids.at(-1))).status, 204);
});
test('自己的可以刪掉，字真的清空；別人的刪不掉，站長也放不回去', async () => {
  const { person, db, owner } = setup(), a = person(), b = person(), { comment } = await a.say('我叫小明');
  await b.gone(comment.id); assert.equal((await b.see()).length, 1);
  assert.equal((await person().gone(comment.id)).status, 400, '沒有裝置代號');
  await a.flag(comment.id); assert.equal((await b.see()).length, 1, '檢舉自己的沒有用');
  assert.equal((await a.gone(comment.id)).status, 204); assert.deepEqual([(await b.see()).length, (await a.see()).length], [0, 0]);
  assert.deepEqual(db.rows('SELECT text, state FROM comments'), [{ text: '', state: 'gone' }]);
  await owner({ id: comment.id, act: 'up' }); assert.equal((await b.see()).length, 0);
  assert.equal((await a.say('重寫一次')).status, 201, '刪掉以後今天還能重寫');
});
test('管理頁：檢舉的排最前面，兩週前的和下架的站不列；拿掉的 90 天後刪掉', async () => {
  const { db, owner, clock } = setup({ sites: SITES.map((s) => (s.id === 'fortune' ? { ...s, off: true } : s)) });
  const put = (id, site, state, days) => db.rows("INSERT INTO comments (id,u,site,pet,text,state,created_at) VALUES (?,'x',?,'egg','字',?,?)", id, site, state, clock.t - days * DAY);
  put('new', 'usanp', 'up', 0); put('old', 'usanp', 'up', 15); put('held', 'usanp', 'held', 40); put('off', 'fortune', 'held', 1); put('gone', 'usanp', 'gone', 1); put('down', 'usanp', 'down', KEEP_DAYS + 1); put('mine', 'usanp', 'gone', KEEP_DAYS + 1);
  assert.deepEqual((await owner()).comments.map((c) => c.id), ['held', 'new']);
  await checkLinks(db, [], { now: clock.t, fetch: async () => new Response('') });
  assert.deepEqual(db.rows('SELECT id FROM comments ORDER BY id').map((r) => r.id), ['gone', 'held', 'new', 'off', 'old']);
});
test('擋得到：聯絡方式', () => {
  for (const t of ['看 http://x.tw', 'www.abc.com', 'abc.com.tw 很好', 'abc . com', '我的站點 com', 't.me/abc', 'ａｂｃ．ｃｏｍ', 'me＠gmail', '找 @sheep_123', '0912345678', '0912-345-678', '０９１２ ３４５ ６７８', '(02) 2345-6789', '+886 912 345 678', '零九一二三四五六七八', '加我 line', '加我的賴', '我的 IG 是 abc', 'LINE ID：abc', '搜尋 discord']) assert.equal(problem(t), 'contact', t);
});
test('擋得到：難聽的話', () => {
  for (const t of ['幹你娘', '幹 你 娘', '操你媽', '他媽的爛', '媽的，好難', '雞掰', '機.掰', '靠北喔', '靠腰', '白癡', '你這智障', '去死啦', '賤人', 'fuck', 'FUCKING bad', 'f.u.c.k off'.replace(/\./g, ''), 'what the shit', 'wtf', 'ㄍㄋㄋ']) assert.equal(problem(t), 'rude', t);
});
test('不誤擋學習網站常見的話', () => {
  for (const t of ['樹幹你看過嗎', '他很能幹，你也是', '幹細胞好神奇', '你在幹嘛', '玩了三小時', '共三小題', '台灣最靠北邊的島', '低能量的光', '智慧和能力', '垃圾分類好玩', '過去死亡率很高', '不分貴賤人人平等', '我媽的手機也可以玩', '媽媽的話', '做體操你要先暖身', '公車機巴士站', '圓周率是 3.14159265358979', '1 2 3 4 5 6 7 8 9 10', '01 02 03 04 05', '2026-12-30 玩的', '答對 1000000000 題', 'I like it. Live long!', 'So fun. Me too', 'node.js 很難', '線上 online: 好玩', '我們更加依賴是因為', '信賴是一種美德', '我的賴床時間', '參加飛機模型課', '我的 line 畫歪了'.replace(' line', '線'), 'class assignment', 'Scunthorpe', 'a cocktail', '3+5=8', '8:30 上課', '😀👍']) assert.equal(problem(t), null, t);
});
test('疊很多符號的字和看不見的字會整理掉', () => {
  assert.equal(tidy('a' + '\u0301'.repeat(30)), 'a\u0301\u0301'); assert.equal(tidy('\u3164好\u2800 玩\n\n喔'), '好 玩 喔');
});
test('介紹頁：作者不要留言的站，沒有留言的按鈕和區塊，分享和回報還在', () => {
  const a = { view: viewer({}), share: {}, isles: {}, shared: [], play: () => '' }, s = SITES.find((x) => !x.off), page = (more) => sitePage(a, { ...s, ...more });
  for (const has of ['id="comments"', 'href="#comments"', 'data-write-form', 'data-act']) assert.deepEqual([page().includes(has), page({ talk: false }).includes(has)], [true, false], has);
  for (const has of ['data-share', 'data-report>']) assert.ok(page({ talk: false }).includes(has), has);
});
