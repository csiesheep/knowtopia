// 在本機跑建置好的網站：靜態檔案、_headers、真的 Worker，加上記憶體裡的 SQLite。給 page.mjs 用，也可以 node tests/serve.mjs 自己打開看。
import http from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fakeD1 } from './d1.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const root = (d) => path.join(import.meta.dirname, '..', d);

function files(dir) {
  const csp = readFileSync(path.join(root(dir), '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
  const moved = existsSync(path.join(root(dir), '_redirects')) ? readFileSync(path.join(root(dir), '_redirects'), 'utf8').trim().split('\n').map((l) => l.split(' ')) : [];
  return (pathname) => {
    const to = moved.find(([from]) => from === pathname);
    if (to) return new Response(null, { status: Number(to[2]), headers: { location: to[1] } });
    const at = path.join(root(dir), decodeURIComponent(pathname));
    if (!pathname.endsWith('/') && existsSync(at) && statSync(at).isDirectory()) return new Response(null, { status: 307, headers: { location: pathname + '/' } });
    const f = pathname.endsWith('/') ? path.join(at, 'index.html') : existsSync(at) ? at : at + '.html';
    if (!existsSync(f)) return new Response(null, { status: 404 }); // 找不到的交給 Worker，跟線上一樣
    return new Response(readFileSync(f), { headers: { 'content-type': TYPES[path.extname(f)], 'content-security-policy': csp } });
  };
}

/** worker：{ fetch(request, env) }；dir：靜態檔案的資料夾；headers：每個請求多加的標頭。 */
export async function serve({ worker, dir = 'dist', db = fakeD1(), env = {}, headers = {}, port = 0 }) {
  const file = files(dir);
  const state = { down: false, requests: [] };
  const full = { DB: db, ASSETS: { fetch: async (r) => file(new URL(r.url).pathname) }, ...env };
  const server = http.createServer(async (q, r) => {
    const body = []; for await (const c of q) body.push(c);
    const url = `http://${q.headers.host}${q.url}`, api = new URL(url).pathname.includes('/api/');
    if (api) state.requests.push({ method: q.method, path: q.url, body: Buffer.concat(body).toString() });
    if (api && state.down) return q.socket.destroy();
    const request = new Request(url, { method: q.method, headers: { ...q.headers, ...headers }, body: body.length ? Buffer.concat(body) : undefined });
    let res = api ? null : file(new URL(url).pathname);
    if (!res || res.status === 404) res = await worker.fetch(request, full, { waitUntil() {} });
    r.writeHead(res.status, Object.fromEntries(res.headers));
    r.end(Buffer.from(await res.arrayBuffer()));
  });
  await new Promise((ok) => server.listen(port, ok));
  return { url: `http://localhost:${server.address().port}`, db, state, close: () => server.close() };
}

if (import.meta.filename === process.argv[1]) {
  const { default: worker } = await import('../src/worker.js');
  console.log((await serve({ worker, port: 8787 })).url);
}
