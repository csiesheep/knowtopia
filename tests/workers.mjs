// 兩個 Worker 在真的執行環境（workerd）加本機 D1 上跑一遍。tests/d1.mjs 是一般的 SQLite，有些 D1 的限制只有這裡看得到。
// 用法：npm run check:workers 。每日檢查那一步會真的連到收錄的站各一次。
import { execFile, execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import { AUD, EMAIL, signer } from './jwt.mjs';
import { NPX } from '../tools/npx.mjs';
import { SITES } from '../src/shared/data.js';

const cwd = path.join(import.meta.dirname, '..'), state = mkdtempSync(path.join(tmpdir(), 'knowtopia-')), run = promisify(execFile);
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' };
const kids = [], logs = {};
const me = await signer(), certs = http.createServer((q, r) => r.setHeader('content-type', 'application/json').end(JSON.stringify({ keys: [me.jwk] })));
await new Promise((ok) => certs.listen(0, ok));
const TEAM = `http://localhost:${certs.address().port}`;

function dev(name, port, args) {
  const p = spawn(NPX[0], [...NPX.slice(1), 'wrangler@4', 'dev', '--port', port, '--inspector-port', port + 100, '--persist-to', state, ...args], { cwd, env, detached: process.platform !== 'win32', windowsHide: true });
  logs[name] = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { logs[name] += d; });
  kids.push(p);
  return `http://localhost:${port}`;
}
async function up(url) {
  for (let i = 0; i < 120; i++) { try { return await fetch(url); } catch { await new Promise((r) => setTimeout(r, 300)); } }
  throw new Error('起不來 ' + url);
}
function stop() { for (const k of kids.splice(0)) { try { if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(k.pid), '/T', '/F'], { stdio: 'ignore' }); else process.kill(-k.pid, 'SIGTERM'); } catch { /* 已經停了 */ } } }

try {
  await run(NPX[0], [...NPX.slice(1), 'wrangler@4', 'd1', 'migrations', 'apply', 'knowtopia', '--local', '--persist-to', state], { cwd, env });
  const A = dev('公開', 8821, []);
  await up(A); // 一個一個起來：同時打開同一個本機資料庫，忙的時候會鎖住
  const B = dev('管理', 8822, ['-c', 'admin/wrangler.jsonc', '--test-scheduled', '--var', `ACCESS_AUD:${AUD}`, '--var', `ACCESS_TEAM:${TEAM}`, '--var', `OWNER_EMAIL:${EMAIL}`]);
  await up(B);
  let cookie = '';
  const ask = async (method, url, body, headers = {}) => {
    const r = await fetch(url, { method, redirect: 'manual', body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', origin: new URL(url).origin, cookie, ...headers } });
    const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch { /* 網頁 */ }
    return { status: r.status, headers: r.headers, text, data };
  };
  // 公開網站
  for (const [p, status] of [['/', 200], ['/site/usanp', 307], ['/site/usanp/', 200], ['/nope', 404], ['/robots.txt', 200], ['/api/nope', 404]]) assert.equal((await ask('GET', A + p)).status, status, p);
  assert.match((await ask('GET', A + '/')).headers.get('content-security-policy'), /default-src 'none'/);
  // 找不到的不能記住（剛換版那幾秒，圖和程式可能還沒傳到）；找得到的可以記一年
  for (const p of ['/shots/none.webp', '/assets/none.css', '/nope']) for (const how of ['GET', 'HEAD']) {
    const r = await ask(how, A + p); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
    assert.deepEqual([r.status, r.headers.get('cache-control'), r.text.includes('找不到這一頁')], [404, 'no-store', how === 'GET'], `${how} ${p}`);
  }
  const shot = (await ask('GET', A + '/')).text.match(/\/shots\/[\w-]+\.webp/)[0];
  for (const p of [shot, shot + '?m1']) { const r = await ask('GET', A + p); assert.deepEqual([r.status, r.headers.get('content-type'), /immutable/.test(r.headers.get('cache-control'))], [200, 'image/webp', true], p); }
  const rec = await ask('POST', A + '/api/recs', { url: 'https://example.com/bridges', note: '橋怎麼蓋', tags: ['科普'] });
  assert.equal(rec.status, 201);
  cookie = rec.headers.getSetCookie()[0].split(';')[0];
  assert.equal((await ask('GET', A + '/api/recs')).data.recs[0].state, 'pending');
  assert.equal((await ask('POST', A + '/api/reports', { site: 'usanp', why: 'wrong', note: '字打錯' })).status, 201);
  const talk = await ask('POST', A + '/api/comments', { site: 'usanp', text: '很好玩', pet: 'fox-big' }); assert.equal(talk.status, 201, talk.text);
  assert.equal((await ask('POST', A + '/api/comments', { site: 'fortune', text: '看 abc.com' })).data.error, 'contact');
  assert.equal((await ask('GET', A + '/api/comments?site=usanp')).data.comments[0].mine, true);
  assert.equal((await ask('POST', A + '/api/comments/flag', { id: talk.data.comment.id }, { cookie: '' })).status, 204);
  assert.equal((await ask('GET', A + '/api/comments?site=usanp', undefined, { cookie: '' })).data.comments.length, 0);
  assert.equal((await ask('POST', A + '/api/events', { dev: 'mobile', ref: 'threads', events: [{ t: 'visit', k: 'home' }, { t: 'src', k: 'threads-1228' }, { t: 'mine', k: 'pet' }, { t: 'home', k: 'p:fox+s:baby+t:tent' }, { t: 'view', k: 'usanp' }, { t: 'out', k: 'usanp' }, { t: 'miss', k: '數學' }] })).status, 204);
  assert.equal((await ask('PUT', A + '/api/saved', { ids: ['usanp', 'fortune'] })).status, 204);
  // 管理頁
  const jwt = { 'cf-access-jwt-assertion': await me.sign({ iss: TEAM }) }, api = B + '/knowtopia/api/';
  assert.equal((await ask('GET', B + '/knowtopia/')).status, 200);
  assert.equal((await ask('GET', api + 'todo')).status, 401);
  for (const range of ['today', '7d', '30d']) {
    const s = await ask('GET', `${api}stats?range=${range}`, undefined, jwt);
    assert.equal(s.status, 200, s.text);
    assert.deepEqual([s.data.people, s.data.fresh, s.data.open, s.data.outs, s.data.misses], [1, 1, 1, 1, [{ k: '數學', n: 1 }]]);
    assert.deepEqual([s.data.refs, s.data.pages, s.data.srcs, s.data.mine, s.data.line.now.at(-1)], [[{ ref: 'threads', dev: 'mobile', n: 1, open: 1, was: null }], [{ k: 'home', n: 1, open: 1 }], [{ k: 'threads-1228', n: 1, open: 1 }], { did: { pet: 1 }, was: null, pets: [{ k: 'fox', n: 1 }], sizes: [{ k: 'baby', n: 1 }], things: [{ k: 'tent', n: 1 }], stay: { played: { base: 0, back: 0 }, not: { base: 0, back: 0 } } }, 1]);
  }
  const post = async (what, body) => { const r = await ask('POST', api + what, body, jwt); assert.equal(r.status, 200, r.text); return r.data; };
  assert.equal((await post('recs', { url_norm: 'example.com/bridges', act: 'approve', main: '科普', subs: ['工程'] })).recs[0].state, 'approved');
  assert.equal((await post('reports', { site: 'usanp', act: 'fix', note: '改字' })).reports[0].act, 'fix');
  assert.equal((await post('comments', { id: talk.data.comment.id, act: 'up' })).comments[0].state, 'up'); assert.equal((await ask('GET', A + '/api/comments?site=usanp')).data.comments.length, 1);
  await post('broken', { site: 'usanp', act: 'none' });
  const first = SITES.find((s) => !s.off).id; // 一次只查一批，從清單最前面開始
  await ask('GET', B + '/__scheduled?cron=*');
  for (let i = 0; i < 40 && !logs['管理'].includes(`"${first}":`); i++) await new Promise((r) => setTimeout(r, 250)); // 紀錄可能晚一點才印出來（Windows）
  assert.ok(logs['管理'].includes(`"${first}":`), '每日檢查有跑完');
  // 更新工具
  stop(); await new Promise((r) => setTimeout(r, 1500));
  const queue = async (...a) => (await run('node', ['tools/queue.mjs', ...a], { cwd, env: { ...env, LOCAL: state } })).stdout;
  const q = JSON.parse(await queue());
  assert.deepEqual([q.要上架.length, q.要上架[0].main, q.要上架[0].notes, q.回報.length, q.回報[0].act_note], [1, '科普', '橋怎麼蓋', 1, '改字']);
  // 印出來之後又改按下架：--done 不可以把它當作做完
  const sql = (command) => run(NPX[0], [...NPX.slice(1), 'wrangler@4', 'd1', 'execute', 'knowtopia', '--local', '--persist-to', state, '--command', command], { cwd, env });
  await sql("UPDATE reports SET act = 'off', acted_at = acted_at + 1");
  assert.match(await queue('--done'), /這些按了上架，但網站資料裡沒有[^]*example\.com\/bridges/);
  assert.equal(JSON.parse(await queue()).回報[0].act, 'off');
  await queue('--done');
  assert.equal(JSON.parse(await queue()).回報.length, 0);
  console.log('兩個 Worker 在真的執行環境都正常');
} catch (e) {
  console.log(String(e.stack || e)); for (const [n, l] of Object.entries(logs)) console.log(`--- ${n}\n` + l.split('\n').filter((x) => /rror/.test(x)).slice(0, 10).join('\n'));
  process.exitCode = 1;
} finally { stop(); certs.close(); rmSync(state, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); }
