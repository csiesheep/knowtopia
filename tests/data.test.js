import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { SITES, ISLES, byUrl, checkData, isleOf, live, withTag } from '../src/shared/data.js';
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
  assert.match(bad({ isles: [...ISLES, { slug: 'math', name: '數學', about: '算數學的站', color: '#aabbcc' }] }), /「數學」島沒有插圖/);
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
  assert.deepEqual(withTag('中文').map((s) => s.id), ['stroke-dino', 'little-poet']);
  assert.deepEqual(withTag('唐詩').map((s) => s.id), ['little-poet']);
  assert.ok(live.every(isleOf));
});
