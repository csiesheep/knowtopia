// 公開網站的 Worker。只有 /api/* 和找不到的網址會進來，其他都是 dist/ 裡的靜態檔案。
import { ISLES, SITES, TAGS } from './shared/data.js';
import { PER_IP, makeApi } from './server/api.js';
import { fail } from './server/http.js';
import { overDay, tooMany } from './server/limit.js';

const LIMITS = { '/api/recs': 20, '/api/reports': 20, '/api/events': 400, '/api/saved': 200, '/api/comments': 40, '/api/comments/flag': 10, '/api/comments/gone': 20 };
const over = (request, bucket, n) => overDay(globalThis.caches?.default, request.headers.get('cf-connecting-ip'), bucket, n, PER_IP[bucket]);
let api, forEnv;
/** 找不到：給 404 那一頁，不可以記住。圖或程式可能只是還沒傳到，下次就有了。 */
async function lost(request, env) {
  const r = await env.ASSETS.fetch(request);
  if (r.status !== 404) return r;
  const page = await env.ASSETS.fetch(new Request(new URL('/404', request.url)));
  const headers = { ...Object.fromEntries(page.headers), 'cache-control': 'no-store' };
  return new Response(request.method === 'HEAD' ? null : page.body, { status: 404, headers });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return lost(request, env);
    if (forEnv !== env) { api = makeApi({ db: env.DB, sites: SITES, isles: ISLES.map((i) => i.slug), slugs: TAGS.map((t) => t.slug), tagNames: TAGS.map((t) => t.name), over }); forEnv = env; }
    if (request.method !== 'GET' && LIMITS[pathname] && await tooMany(request.headers.get('cf-connecting-ip'), pathname, LIMITS[pathname])) return fail(429, 'slow_down');
    return api(request);
  },
};
