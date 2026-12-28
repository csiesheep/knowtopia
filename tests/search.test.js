import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { live } from '../src/shared/data.js';
import { makeIndex, parseT2S, search } from '../src/shared/search.js';

const t2s = parseT2S(readFileSync(path.join(import.meta.dirname, '../data/t2s.txt'), 'utf8'));
const index = makeIndex(live, t2s);
const find = (q) => search(index, q);

test('簡體、全形、大小寫、別名都找得到', () => {
  assert.deepEqual(find('国家公园'), ['usanp']);
  assert.deepEqual(find('ＵＳＡＮＰ'), ['usanp']);
  assert.deepEqual(find('National Park'), ['usanp']);
  assert.deepEqual(find('唐詩'), ['little-poet']);
});
test('作者和介紹也找得到', () => {
  assert.deepEqual(find('小羊').sort(), ['3dwiki', 'fortune', 'usanp']);
  assert.deepEqual(find('命書'), ['fortune']);
});
test('幾個詞都要符合', () => {
  assert.deepEqual(find('中文 筆順').sort(), ['hanzi-practice', 'kids-chinese', 'moedict', 'stroke-dino']);
  assert.deepEqual(find('中文 公園'), []);
});
test('站名符合的排在標籤前面', () => {
  const i = makeIndex([
    { id: 'c', name: '其他', line: '講詩', tags: ['x'] }, { id: 'b', name: '其他', line: '', tags: ['詩'] },
    { id: 'a', name: '詩的家', line: '', tags: ['x'] }, { id: 'z', name: '詩', line: '', tags: ['x'] },
  ], t2s);
  assert.deepEqual(search(i, '詩'), ['z', 'a', 'b', 'c']);
});
test('沒打字是全部，打了符號是沒有', () => {
  assert.deepEqual(find('  '), live.map((s) => s.id));
  assert.deepEqual(find('！？'), []);
});
