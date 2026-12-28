import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ISLES, live } from '../src/shared/data.js';
import { BY_PET } from '../src/client/talk.js';
import * as p from '../src/shared/play.js';

const D = '2026-12-26', open = ['a', 'b', 'c', 'd'], min = 60e3;
const ids = (news) => news.filter((n) => n.sticker).map((n) => n.sticker);

test('去幾座島、去幾天，各有貼紙，每張只拿一次', () => {
  const s = p.blank(), go = (isle, days = 1) => ids(p.went(s, { isle, days }, open, D));
  assert.deepEqual(go('a'), ['boat', 'i-a']); assert.deepEqual(go('a', 2), []); assert.deepEqual(go('b'), ['i-b']);
  assert.deepEqual(go('c'), ['i-c', 'wheel']); assert.deepEqual(go('d', 3), ['i-d', 'compass', 'shell']); assert.deepEqual(go('d', 4), []);
});
test('來三天不用連續；同一天只算一次', () => {
  const s = p.blank();
  assert.deepEqual([D, D, '2026-12-29', '2027-02-01', '2027-02-02'].map((d) => ids(p.come(s, d)).join()), ['', '', '', 'sun', '']); assert.equal(s.days, 4);
});
const away = (n, isle = 'chinese') => ({ ms: n * min, isle });
const found = (news) => news.filter((n) => n.found).map((n) => n.found);
test('待一分鐘以上才有小魚，一天最多 5 條、1 樣東西，隔天重算', () => {
  const s = p.blank(); p.come(s, D); p.adopt(s, 'fox', D);
  assert.deepEqual(p.back(s, { ms: 59e3 }, D), []); assert.deepEqual(p.back(s, { ms: NaN }, D), []);
  assert.deepEqual(p.back(s, away(1), D, 0.5), [{ hatched: 'fox' }, { fish: 1 }, { found: 'lantern', isle: 'chinese' }]); assert.deepEqual([s.pets[0].d[0], s.pets[0].t], [D, 2]);
  for (let i = 0; i < 9; i++) p.back(s, away(1), D);
  assert.deepEqual([s.fish, s.gifts], [5, ['lantern']]); p.come(s, '2026-12-27'); assert.deepEqual(found(p.back(s, away(1), '2026-12-27')), ['brush']); assert.equal(s.fish, 6);
});
test('「認真看」：5 分鐘到 3 小時之間才算', () => {
  for (const [n, want] of [[4, []], [5, ['lens']], [180, ['lens']], [181, []]]) assert.deepEqual(ids(p.back(p.blank(), away(n), D)), want, String(n));
});
test('去哪座島就撿到哪座島的東西；都有了是海上漂來的；全部都有就沒有了', () => {
  const s = p.blank(); p.adopt(s, 'owl', D); const all = [];
  for (let i = 0; i < 40; i++) { p.come(s, `2027-01-${String(1 + (i % 28)).padStart(2, '0')}`); all.push(...found(p.back(s, away(1, i < 20 ? 'travel' : 'nope'), D))); }
  assert.deepEqual(all.slice(0, 4), ['sign', 'tent', 'balloon', 'flowers']); assert.equal(new Set(all).size, all.length);
  assert.deepEqual(all.filter((id) => !['travel', ''].includes(p.THINGS[id][1])), [], '沒去過的島，東西不會自己跑來'); assert.equal(p.next(s, 'nope'), undefined);
});
test('吃 5 條長大，15 條當船長；當天還沒拿到東西，長大才有禮物；每一隻都養完就沒有蛋了', () => {
  const s = p.blank(); s.fish = 999;
  assert.deepEqual(p.feed(s, D), [], '還沒有小動物');
  for (const k of Object.keys(p.PETS)) {
    assert.ok(p.canAdopt(s)); p.adopt(s, k, D); assert.deepEqual(p.adopt(s, k, D), [], '同一顆不重複'); assert.deepEqual(p.feed(s, D), [], '蛋不吃東西');
    p.back(s, away(1), D); const grew = []; for (let i = 0; i < 20; i++) { const n = p.feed(s, D)[0]; if (n?.grew) grew.push([i + 1, n.grew]); }
    assert.deepEqual(grew, [[5, 'big'], [15, 'captain']]); assert.deepEqual([p.pet(s).d, p.pet(s).h], [[D, D, D], 'captain']);
  }
  assert.ok(!p.canAdopt(s)); assert.ok(s.got.paw); assert.equal(s.gifts.length, 1, '同一天再怎麼長大也只有一樣');
  p.come(s, '2026-12-27'); const last = p.pet(s); last.f = 4; assert.deepEqual(p.feed(s, '2026-12-27').map((n) => n.grew || !!n.found), ['big', true]); assert.deepEqual([s.found, found(p.back(s, away(1), '2026-12-27'))], [1, []], '長大拿到了，逛島就不再撿到');
});
test('帽子：長大才能戴，要夠多貼紙；船長帽要自己當船長', () => {
  const s = p.blank(); p.adopt(s, 'fox', D); const me = p.pet(s); me.f = 4; s.got = { a: D, b: D, c: D };
  p.wear(s, 'fox', 'flower'); assert.equal(me.h, ''); me.f = 5; me.d[0] = D; p.wear(s, 'fox', 'flower'); assert.equal(me.h, 'flower');
  for (const no of ['bow', 'captain', 'constructor']) { p.wear(s, 'fox', no); assert.equal(me.h, 'flower', no); }
  me.f = 15; p.wear(s, 'fox', 'captain'); assert.equal(me.h, 'captain'); p.wear(s, 'fox', ''); assert.equal(me.h, '');
});
test('佈置：擺、移、轉向、收起來；沒有的和沒打開的擺不了；不會掉進海裡', () => {
  const s = p.blank(); p.adopt(s, 'fox', D); s.have.bus = D; s.have.cat = D; s.gifts = ['cat'];
  p.place(s, 'bus', 60, 50); p.place(s, 'rocket', 50, 50); p.place(s, 'cat', 50, 50); assert.deepEqual(s.home.put.map((x) => x[0]), ['palm', 'bus']);
  p.place(s, 'bus', 60, 50, true); assert.deepEqual(s.home.put[1], ['bus', 60, 50, 1]); p.place(s, 'bus', 900, -900); const [, x, y, f] = s.home.put[1]; assert.ok(((x - 50) / 37) ** 2 + ((y - 44) / 32) ** 2 < 1.05 && f === 1);
  p.stow(s, 'bus'); assert.equal(s.home.put.length, 1); assert.ok(s.have.bus);
  assert.deepEqual(p.unwrap(s), [{ opened: 'cat' }]); assert.deepEqual(p.unwrap(s), []); const at = s.home.put.at(-1); for (const [id, a, b] of s.home.put.slice(0, 1)) assert.ok(Math.hypot(a - at[1], b - at[2]) > 20, '擺在空的地方，離' + id);
  p.ground(s, 'snow'); p.ground(s, 'toString'); assert.equal(s.home.g, 'snow'); p.nameHome(s, '  泡泡   島\n'); assert.equal(s.home.n, '泡泡 島');
});
test('島上最多擺 5 樣：滿了可以交換，禮物先收進箱子；以前擺太多的留最近的', () => {
  const s = p.blank(), ids = ['palm', 'bus', 'cat', 'moon', 'lamp', 'pond', 'fire']; for (const id of ids) s.have[id] = D; s.gifts = ['fire'];
  for (const id of ids) p.place(s, id, 50, 40); const on = () => s.home.put.map((x) => x[0]); assert.deepEqual(on(), ids.slice(0, 5)); assert.ok(p.full(s));
  p.place(s, 'bus', 30, 40); assert.deepEqual(s.home.put[1], ['bus', 30, 40, 0], '滿了還是可以移'); p.swap(s, 'bus', 'pond'); assert.deepEqual(s.home.put[1], ['pond', 30, 40, 0]);
  p.swap(s, 'bus', 'rocket'); p.swap(s, 'pond', 'fire'); p.swap(s, 'pond', 'rocket'); p.swap(s, 'pond', 'palm'); assert.deepEqual(on(), ['palm', 'pond', 'cat', 'moon', 'lamp'], '沒有的、沒打開的、已經在島上的都換不了');
  assert.deepEqual(p.unwrap(s), [{ opened: 'fire', kept: true }]); assert.deepEqual([on().length, s.gifts], [5, []]);
  const old = { have: s.have, home: { put: ids.map((id) => [id, 50, 44, 0]) } }; assert.deepEqual(p.clean(old).home.put.map((x) => x[0]), ids.slice(-5)); assert.equal(Object.keys(p.clean(old).have).length, 7, '東西都還在');
});
test('存檔壞掉或被改過，只留看得懂的；備份來回一樣，放得進 cookie', () => {
  for (const bad of [null, 5, 'x', [], { got: [1], pets: {} }, { fish: -1, days: 1.5, day: '<b>' }, { home: { put: [['bus', 1, 2, 0]], g: 'x', n: null }, gifts: ['bus'] }]) assert.deepEqual(p.clean(bad), p.blank());
  const things = Object.keys(p.THINGS), full = { ...p.blank(), got: Object.fromEntries([...p.STICKERS.map((x) => x.id), ...Array.from({ length: 20 }, (_, i) => 'i-' + 'abcdefghij'[i % 10].repeat(9) + 'xy'[+(i > 9)])].map((x) => [x, D])),
    have: Object.fromEntries(things.map((x) => [x, D])), fish: 99, days: 99, day: D, today: 5, found: 1, egg: 1, pets: Object.keys(p.PETS).map((k) => ({ k, n: '我是船長小寶貝喔', f: 15, t: 4, h: 'captain', d: [D, D, D] })), home: { n: '我們的快樂小島嶼', g: 'sakura', put: things.slice(0, 5).map((id) => [id, 50, 44, 1]) } };
  assert.deepEqual(p.clean(full), full); assert.deepEqual(p.unpack(p.pack(full)), full); assert.match(p.pack(full), /^[\w-]+$/); assert.ok(p.pack(full).length < 3500, `備份 ${p.pack(full).length} 字`);
  assert.equal(p.unpack('%%%'), null);
});
test('補回備份：貼紙和東西兩邊都留，小動物和島用備份的', () => {
  const now = { ...p.blank(), day: D, days: 1, got: { boat: D } }, old = p.clean({ days: 7, day: '2026-12-20', today: 5, found: 2, fish: 3, got: { paw: D }, have: { palm: D, bus: D }, gifts: ['bus'], pets: [{ k: 'fox', f: 9, d: [D] }], home: { n: '島', g: 'sand', put: [['palm', 50, 44, 0]] } });
  const m = p.merge(now, old);
  assert.equal(p.merge({ ...now, day: old.day }, old).days, 7, '同一天不重複算'); const r = structuredClone(now); assert.deepEqual(ids(p.restore(r, old, D)), ['sun'], '天數接著算，補發三天都來');
  assert.deepEqual([m.days, m.fish, m.today, m.found, Object.keys(m.got).sort(), m.pets, m.home, m.gifts], [8, 3, 0, 0, ['boat', 'paw'], old.pets, old.home, ['bus']]);
  assert.deepEqual(p.clean(m), m); assert.deepEqual(p.unpack(btoa(JSON.stringify({ pets: [{ k: 'fox', n: 'a', f: 3, d: [5] }] }))).pets[0].f, 3, '舊的備份寫法也讀得懂');
});
test('日記：新的在前面，沒打開的禮物不會先說出來', () => {
  const s = p.blank(); p.adopt(s, 'fox', D); p.back(s, away(1), '2026-12-27'); s.have.bus = '2026-12-28';
  assert.deepEqual(p.diary(s).map((x) => x.thing || x.what), ['bus', 'born', 'palm']);
});
test('每張貼紙、每樣東西、帽子、地面、每隻小動物的每個樣子都有圖；有站的島都撿得到東西', () => {
  const has = (n) => existsSync(path.join(import.meta.dirname, `../data/play/${n}.svg`)), each = (o, f) => Object.keys(o).flatMap(f);
  for (const n of [...p.STICKERS.map((x) => 'sticker-' + x.id), ...each(p.THINGS, (x) => ['t-' + x]), ...each(p.HATS, (x) => ['hat-' + x, 'icon-' + x]), ...each(p.GROUNDS, (x) => ['g-' + x]), ...each(p.PETS, (k) => [`egg-${k}`, `${k}-aboard`, ...['', '-glad', '-nap'].flatMap((m) => [`${k}-baby${m}`, `${k}-big${m}`])]), 'fish', 'ball', 'gift']) assert.ok(has(n), n);
  const isles = new Set(ISLES.map((i) => i.slug)); for (const [id, [name, isle, width, fact]] of Object.entries(p.THINGS)) assert.ok(name && fact && width > 9 && (!isle || isles.has(isle)), id);
  for (const s of live) { const isle = ISLES.find((i) => i.name === s.tags[0]).slug; assert.ok(Object.values(p.THINGS).some((t) => t[1] === isle), isle); }
});
test('島上只有一隻：挑蛋、孵出來、從圖鑑叫來，都是換牠來；還沒孵的蛋換掉，養過的都留著', () => {
  const s = p.blank(), all = () => s.pets.map((x) => x.k); s.fish = 9; assert.equal(p.pet(s), undefined);
  p.adopt(s, 'fox', D); p.adopt(s, 'cat', D); assert.deepEqual(all(), ['cat'], '蛋換掉了'); assert.deepEqual(s.home.put.map((x) => x[0]), ['palm'], '本來就有的樹只有一棵');
  p.back(s, away(1), D); assert.equal(s.pets[0].d[0], D); p.feed(s, D);
  p.adopt(s, 'dog', D); p.adopt(s, 'owl', D); assert.deepEqual(all(), ['cat', 'owl'], '孵出來的還在，蛋最多一顆'); assert.equal(p.eggOf(s).k, 'owl'); assert.deepEqual(p.feed(s, D), [], '島上是蛋，蛋不吃');
  p.call(s, 'cat'); p.call(s, 'nope'); assert.equal(p.pet(s).k, 'cat'); assert.ok(p.feed(s, D)[0].ate); assert.equal(p.pet(s).f, 2);
  assert.equal(p.back(s, away(1), D)[0].hatched, 'owl', '蛋不在島上也孵得出來'); assert.equal(p.pet(s).k, 'owl', '孵出來就換牠在島上'); assert.equal(p.eggOf(s), undefined);
  p.call(s, 'cat'); p.pet(s).f = 15; assert.deepEqual(p.feed(s, D), [], '船長吃飽了'); assert.deepEqual(s.pets.map((x) => [x.k, x.f]), [['owl', 0], ['cat', 15]]);
});
test('備份慢慢來：兩邊的小動物都留著，同一隻留長得比較大的，蛋還是最多一顆', () => {
  const one = (k, f, hatched = true, n = '') => ({ k, n, f, t: 0, h: '', d: [hatched ? D : '', '', ''] }), both = (now, old) => p.merge({ ...p.blank(), pets: now }, { ...p.blank(), pets: old }).pets.map((x) => [x.k, x.f, x.d[0] ? 1 : 0]);
  assert.deepEqual(both([one('dog', 0, false)], [one('cat', 7)]), [['cat', 7, 1], ['dog', 0, 0]], '等備份的時候挑的蛋還在');
  assert.deepEqual(both([one('dog', 0, false)], [one('cat', 7), one('owl', 0, false)]), [['cat', 7, 1], ['dog', 0, 0]], '兩顆蛋，留剛挑的');
  assert.deepEqual(both([one('cat', 0, false)], [one('cat', 7)]), [['cat', 7, 1]]); assert.deepEqual(both([one('cat', 2)], [one('cat', 0, false)]), [['cat', 2, 1]]);
  assert.deepEqual(both([], [one('fox', 0, false)]), [['fox', 0, 0]]); assert.deepEqual(both([one('fox', 1)], []), [['fox', 1, 1]]);
});
test('每隻小動物都有自己會說的話', () => { for (const k of Object.keys(p.PETS)) assert.ok(BY_PET[k]?.length > 1, k); assert.equal(Object.keys(BY_PET).length, Object.keys(p.PETS).length); });
test('給統計用的那一行：沒有名字和位置，亂寫的認得出來', () => {
  const s = p.blank(); assert.equal(p.sketch(s), '', '還沒挑蛋');
  p.adopt(s, 'cat', D); assert.equal(p.sketch(s), 'p:cat+s:egg+t:palm'); p.back(s, away(1), D); p.rename(s, 'cat', '小白'); p.nameHome(s, '我家');
  const line = p.sketch(s); assert.match(line, /^p:cat\+s:baby\+t:palm/); assert.ok(!/小白|我家|\d/.test(line)); assert.ok(p.isSketch(line));
  const all = [...Object.keys(p.PETS).map((k) => 'p:' + k), 's:captain', ...Object.keys(p.THINGS).slice(0, p.ROOM).map((k) => 't:' + k)].join('+'); assert.ok(p.isSketch(all), '全部都養了也放得下：' + all.length);
  for (const bad of ['', 'p:小白', 'p:cat+p:cat', 'x:cat', 'p:toString', 'p:cat:1', 'p:cat+', 5, null]) assert.ok(!p.isSketch(bad), String(bad));
});
