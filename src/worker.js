// 公開網站的 Worker。只有 /api/* 會進來，其他都是 dist/ 裡的靜態檔案。
import { ISLES, SITES, TAGS } from './shared/data.js';
import { PER_IP, makeApi } from './server/api.js';
import { fail } from './server/http.js';
import { overDay, tooMany } from './server/limit.js';

const LIMITS = { '/api/recs': 20, '/api/reports': 20, '/api/events': 400, '/api/saved': 200 };
const over = (request, bucket, n) => overDay(globalThis.caches?.default, request.headers.get('cf-connecting-ip'), bucket, n, PER_IP[bucket]);
let api, forEnv;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (forEnv !== env) { api = makeApi({ db: env.DB, sites: SITES, isles: ISLES.map((i) => i.slug), tagNames: TAGS.map((t) => t.name), over }); forEnv = env; }
    if (request.method !== 'GET' && LIMITS[pathname] && await tooMany(request.headers.get('cf-connecting-ip'), pathname, LIMITS[pathname])) return fail(429, 'slow_down');
    return api(request);
  },
};
