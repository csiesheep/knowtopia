import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange } from '../src/client/order.js';

test('排過的在前面，後來才有的新島接在後面，不在的拿掉', () => {
  assert.deepEqual(arrange(['a', 'b', 'c'], []), ['a', 'b', 'c']);
  assert.deepEqual(arrange(['a', 'b', 'c', 'new'], ['c', 'gone', 'a', 'b']), ['c', 'a', 'b', 'new']);
  assert.deepEqual(arrange(['a', 'b'], ['b', 'b', 5, null]), ['b', 'a']);
});
