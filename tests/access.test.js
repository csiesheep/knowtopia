import test from 'node:test';
import assert from 'node:assert/strict';
import { keyring, verifyAccess } from '../src/server/access.js';
import { AUD, EMAIL, TEAM, signer } from './jwt.mjs';

const me = await signer(), stranger = await signer(), rules = { aud: AUD, team: TEAM, email: EMAIL };
const key = keyring(async () => ({ keys: [me.jwk] }));
const ok = (token, r = rules) => verifyAccess(token, key, r);

test('對的登入證明才放行', async () => {
  assert.equal(await ok(await me.sign()), true);
  assert.equal(await ok(await me.sign({ email: 'Owner@Example.com' })), true);
});
test('過期、別人、別的網站、簽章錯、沒有證明都擋', async () => {
  const past = Math.floor(Date.now() / 1000) - 5;
  for (const [why, c, h] of [['過期', { exp: past }], ['還沒生效', { nbf: past + 600 }], ['別人', { email: 'x@example.com' }], ['沒有 email', { email: undefined }], ['別的 app', { aud: ['other'] }], ['別的 team', { iss: 'https://evil.example' }], ['none', {}, { alg: 'none' }], ['crit', {}, { crit: ['x'] }]]) assert.equal(await ok(await me.sign(c, h)), false, why);
  assert.equal(await ok(await stranger.sign()), false, '別的金鑰簽的');
  const [h, , s] = (await me.sign()).split('.'), [, forged] = (await me.sign({ email: 'x@example.com' })).split('.');
  assert.equal(await ok(`${h}.${forged}.${s}`), false, '內容被換過');
  for (const t of [null, undefined, '', 'a.b.c', 'x'.repeat(20000)]) assert.equal(await ok(t), false);
});
test('設定漏了的時候一律擋', async () => {
  const t = await me.sign();
  for (const k of ['aud', 'team', 'email']) assert.equal(await ok(t, { ...rules, [k]: undefined }), false, k);
});
test('抓不到公鑰就擋，換了公鑰會重抓', async () => {
  assert.equal(await verifyAccess(await me.sign(), keyring(async () => { throw new Error('down'); }), rules), false);
  let keys = [me.jwk]; const next = await signer('k2'), ring = keyring(async () => ({ keys }));
  assert.equal(await verifyAccess(await me.sign(), ring, rules), true);
  keys = [next.jwk];
  assert.equal(await verifyAccess(await next.sign(), ring, rules), true);
});
