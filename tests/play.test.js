import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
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
test('待一分鐘以上才有小魚，一天最多 5 條，隔天重算', () => {
  const s = p.blank(); p.come(s, D); p.adopt(s, 'fox');
  assert.deepEqual(p.back(s, 59e3, D), []); assert.deepEqual(p.back(s, NaN, D), []);
  assert.deepEqual(p.back(s, min, D), [{ hatched: 'fox' }, { fish: 1 }]);
  for (let i = 0; i < 9; i++) p.back(s, min, D);
  assert.equal(s.fish, 5); p.come(s, '2026-12-27'); p.back(s, min, '2026-12-27'); assert.equal(s.fish, 6);
});
test('「認真看」：5 分鐘到 3 小時之間才算', () => {
  for (const [ms, want] of [[4 * min, []], [5 * min, ['lens']], [180 * min, ['lens']], [181 * min, []]]) assert.deepEqual(ids(p.back(p.blank(), ms, D)), want, String(ms));
});
test('吃 5 條長大，15 條當船長；船長才能再挑蛋；六隻都養完就沒有了', () => {
  const s = p.blank(); s.fish = 999;
  assert.deepEqual(p.feed(s, D), [], '還沒有小動物');
  for (const k of Object.keys(p.PETS)) {
    assert.ok(p.canAdopt(s)); p.adopt(s, k); assert.deepEqual(p.adopt(s, 'owl'), [], '一次養一隻'); assert.deepEqual(p.feed(s, D), [], '蛋不吃東西');
    p.back(s, min, D); const grew = []; for (let i = 0; i < 20; i++) { const n = p.feed(s, D)[0]; if (n?.grew) grew.push([i + 1, n.grew]); }
    assert.deepEqual(grew, [[5, 'big'], [15, 'captain']]);
  }
  assert.ok(!p.canAdopt(s)); assert.ok(s.got.paw);
});
test('存檔壞掉或被改過，只留看得懂的；備份來回一樣，放得進 cookie', () => {
  for (const bad of [null, 5, 'x', [], { got: [1], pets: {} }, { fish: -1, days: 1.5, day: '<b>' }]) assert.deepEqual(p.clean(bad), p.blank());
  const full = { got: Object.fromEntries([...p.STICKERS.map((x) => x.id), ...Array.from({ length: 20 }, (_, i) => 'i-' + 'abcdefghij'[i % 10].repeat(9) + 'xy'[+(i > 9)])].map((x) => [x, D])), fish: 99, days: 99, day: D, today: 5, egg: 1, pets: Object.keys(p.PETS).map((k) => ({ k, n: '我是船長小寶貝喔', f: 15, out: 1 })) };
  assert.deepEqual(p.unpack(p.pack(full)), full); assert.match(p.pack(full), /^[\w-]+$/); assert.ok(p.pack(full).length < 3500, `備份 ${p.pack(full).length} 字`);
  assert.equal(p.unpack('%%%'), null);
});
test('補回備份：貼紙兩邊都留，小動物用備份的', () => {
  const now = { ...p.blank(), day: D, days: 1, got: { boat: D } }, old = { ...p.blank(), days: 7, day: '2026-12-20', today: 5, fish: 3, got: { paw: D }, pets: [{ k: 'fox', n: '', f: 9, out: 1 }] };
  const m = p.merge(now, old);
  assert.deepEqual([m.days, m.fish, m.today, Object.keys(m.got).sort(), m.pets], [7, 3, 0, ['boat', 'paw'], old.pets]);
});
test('每張貼紙、每隻小動物的每個樣子都有圖', () => {
  const has = (n) => existsSync(path.join(import.meta.dirname, `../data/play/${n}.svg`));
  for (const x of p.STICKERS) assert.ok(has('sticker-' + x.id), x.id);
  for (const k of Object.keys(p.PETS)) for (const n of [`egg-${k}`, ...['baby', 'big', 'captain', 'aboard'].map((x) => `${k}-${x}`)]) assert.ok(has(n), n);
});
