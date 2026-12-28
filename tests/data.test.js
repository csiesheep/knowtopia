import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { SITES, ISLES, byUrl, checkData, elsewhere, inOrder, isleOf, live, nextSites, withTag } from '../src/shared/data.js';
import { normUrl } from '../src/shared/url.js';

const has = (p) => existsSync(path.join(import.meta.dirname, '../data', p));
const find = (u) => byUrl.get(normUrl(u))?.id;

test('網站資料沒有問題', () => assert.deepEqual(checkData({ has }), []));
test('錯的資料會被擋下', () => {
  const one = SITES[0];
  const bad = (over) => checkData({ has, ...over }).join('\n');
  assert.match(bad({ sites: [one, one] }), /代號重複/);
  assert.match(bad({ sites: [{ ...one, id: 'new-one' }] }), /缺截圖/);
  assert.match(bad({ sites: [{ ...one, tags: ['美國'] }] }), /不是島/);
  assert.match(bad({ sites: [{ ...one, line: '字'.repeat(31) }] }), /超過 30/);
  assert.match(bad({ sites: [{ ...one, crop: { ...one.crop, tall: [1000, 0, 300] } }] }), /取景 tall/);
  assert.match(bad({ sites: [{ ...one, crop: undefined }] }), /取景 wide/);
  assert.match(bad({ sites: [{ ...one, key: '' }] }), /key/); assert.match(bad({ sites: [{ ...one, more: ['太短'] }] }), /more/);
  assert.match(bad({ sites: [{ ...one, start: [['別人的頁', 'https://example.com/']] }] }), /「別人的頁」不在這個站裡/);
  assert.match(bad({ sites: [{ ...one, updated: '2025-01-01' }] }), /日期不對/);
  assert.match(bad({ isles: [...ISLES, { slug: 'stars', name: '星星和月亮', about: '算數學的站', color: '#aabbcc' }] }), /島名最多 4 個字/);
  assert.match(bad({ isles: [...ISLES, { slug: 'stars', name: '天文', about: '看星星的站', color: '#aabbcc' }] }), /「天文」島沒有插圖/);
});
test('搬過家的舊網址找得到同一個站', () => {
  assert.equal(find('https://3dwiki.csiesheep.com'), '3dwiki');
  assert.equal(find('http://usanp.csiesheep.com/?utm_source=threads'), 'usanp');
});
test('同一個網域的兩頁是兩個站', () => {
  assert.equal(find('https://vowel-forest-oscar.royalmatch64.chatgpt.site/?v=animation'), 'vowel-forest');
  assert.equal(find('https://vowel-forest-oscar.royalmatch64.chatgpt.site/chinese/strokes/?lesson=1'), 'stroke-dino');
});
test('第一個標籤是島，其他是細分', () => {
  assert.deepEqual(withTag('中文').map((s) => s.id), ['bopomofo-fun', 'storybooks-hk', 'bopomofo-shoot', 'moedict', 'literacy-cloud', 'dizigui', 'guowen-portal', 'zizizhuji', 'coteach-box', 'banban-studio', 'teacher-mommy', 'guoyu-island', 'kids-chinese', 'hanzi-practice', 'learning-island', 'stroke-dino', 'little-poet']);
  assert.deepEqual(withTag('唐詩').map((s) => s.id), ['little-poet']);
  assert.ok(live.every(isleOf));
});
test('島的順序是中文、英文、科普、旅遊、算命；同一天上架的站照島輪流排', () => {
  assert.deepEqual(ISLES.slice(0, 5).map((i) => i.name), ['中文', '英文', '科普', '旅遊', '算命']);
  const s = (id, isle, added = '2026-12-26') => ({ id, tags: [isle], added });
  assert.deepEqual(inOrder([s('a', '算命'), s('b', '中文'), s('c', '中文'), s('d', '算命', '2026-12-27'), { ...s('e', '英文'), off: true }]).map((x) => x.id), ['d', 'b', 'a', 'c']);
});
test('下一站：同一座島的先，不夠再從後面的島各拿一個，不會有自己', () => {
  const s = (id, isle) => ({ id, tags: [isle] });
  const all = [s('c1', '中文'), s('c2', '中文'), s('e1', '英文'), s('t1', '旅遊'), s('f1', '算命'), s('f2', '算命')], ids = (list) => list.map((x) => x.id);
  assert.deepEqual(ids(nextSites(all[1], 3, all)), ['c1', 'e1', 't1']);
  assert.deepEqual(ids(nextSites(all[3], 3, all)), ['f1', 'c1', 'e1']);
  assert.deepEqual(ids(nextSites(all[5], 3, all)), ['f1', 'c1', 'e1']);
  assert.deepEqual(ids(nextSites(all[3], 9, all)), ['f1', 'c1', 'e1', 'f2', 'c2'], '輪完一圈再拿第二個');
  const many = [1, 2, 3, 4, 5].map((n) => s('c' + n, '中文'));
  assert.deepEqual(ids(nextSites(many[3], 3, many)), ['c5', 'c1', 'c2'], '從它後面開始，每個站都有機會被看到');
  assert.deepEqual(ids(elsewhere('中文', 3, all, [all[2]])), ['t1', 'f1', 'f2']);
  assert.deepEqual(nextSites(all[0], 3, [all[0]]), []);
});
