// 管理頁的 Worker：hub-monitor.csiesheep.com/knowtopia/ 。整個網域在 Cloudflare Access 後面，只有使用者進得來。
// secret：ACCESS_AUD、ACCESS_TEAM（https://….cloudflareaccess.com）、OWNER_EMAIL。
import { SITES } from './shared/data.js';
import { keyring, verifyAccess } from './server/access.js';
import { makeAdmin } from './server/admin.js';
import { checkLinks } from './server/check.js';

const FRESH = 300; // 統計快取 5 分鐘，不要每次打開都重讀事件
async function cached(key, make) {
  const cache = caches.default, hit = await cache.match(key);
  if (hit) return hit.json();
  const value = await make();
  await cache.put(key, new Response(JSON.stringify(value), { headers: { 'cache-control': `max-age=${FRESH}` } }));
  return value;
}

let admin, forEnv;
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/knowtopia/api/')) return env.ASSETS.fetch(request);
    if (forEnv !== env) {
      const key = keyring(async () => { const r = await fetch(env.ACCESS_TEAM + '/cdn-cgi/access/certs'); if (!r.ok) throw new Error('certs ' + r.status); return r.json(); });
      const authed = (r) => verifyAccess(r.headers.get('cf-access-jwt-assertion'), key, { aud: env.ACCESS_AUD, team: env.ACCESS_TEAM, email: env.OWNER_EMAIL });
      admin = makeAdmin({ db: env.DB, sites: SITES, authed, cached }); forEnv = env;
    }
    return admin(request);
  },
  async scheduled(event, env) { console.log(JSON.stringify(await checkLinks(env.DB, SITES))); },
};
