import test from 'node:test';
import assert from 'node:assert/strict';
import { normUrl, publicHost } from '../src/shared/url.js';

test('同一個站的不同寫法變成同一個字串', () => {
  assert.equal(normUrl('HTTPS://WWW.Example.com/a/?utm_source=x&b=1#c'), 'example.com/a?b=1');
  assert.equal(normUrl('http://example.com'), normUrl(' https://example.com/?fbclid=abc '));
  assert.notEqual(normUrl('https://example.com/A'), normUrl('https://example.com/a')); // 路徑的大小寫有差
});
test('不是網頁的網址不收', () => {
  for (const u of ['javascript:alert(1)', 'ftp://a.com', '', 'example', null, 'https://a.com/' + 'x'.repeat(500)]) assert.equal(normUrl(u), null, String(u));
});
test('只收公開的網站', () => {
  for (const u of ['http://localhost/', 'http://10.0.0.1/', 'http://2130706433/', 'http://[::1]/', 'http://a:b@x.com/', 'http://nas.local/', 'http://router/']) assert.equal(publicHost(u), false, u);
  assert.equal(publicHost('https://knowtopia.csiesheep.com/usanp/'), true);
});
