// 公開網站的 API。資料庫只存裝置代號的雜湊，不存 IP。
import { normUrl, publicHost } from '../shared/url.js';
import { isSketch } from '../shared/play.js';
import { NOTE_MAX, WHYS } from '../shared/words.js';
import { makeComments } from './comments.js';
import { DAY, chars, clean, fail, json, randomHex, readJson, sameOrigin, sha256, twDay } from './http.js';

export const RECS_PER_DAY = 5;       // 一台裝置
export const REPORTS_PER_DAY = 10;   // 一台裝置
export const ALL_RECS_PER_DAY = 300; // 全站；防止有人換裝置代號一直灌
/** 同一個 IP 一天幾筆。學校、公司很多人共用一個 IP，所以比一台裝置寬 */
export const PER_IP = { recs: 20, reports: 20, events: 3000, comments: 60, flags: 10 };
export const EVENTS_PER_DAY = 15000; // 全站；D1 每天能寫的列數是整個帳號共用的
const BATCH = 20, Q_MAX = 40, YEAR = 400 * 86400;
const KINDS = ['visit', 'view', 'out', 'save', 'isle', 'miss', 'src', 'mine', 'home'], MINE = ['open', 'egg', 'hatch', 'pet', 'grow', 'decor', 'photo'];
const REFS = ['threads', 'google', 'bing', 'yahoo', 'direct', 'line', 'other'];

const cookies = (request) => Object.fromEntries((request.headers.get('cookie') || '').split(/;\s*/).map((p) => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; }));
const setCookie = (name, value, age = YEAR) => ({ 'set-cookie': `${name}=${value}; Max-Age=${age}; Path=/api/; HttpOnly; Secure; SameSite=Lax` });

/** sites：全部的站（含下架的）；isles：島的 slug；slugs：島和標籤的 slug；tagNames：可以選的標籤；over(request, 種類, 幾筆)：這個 IP 今天超過了沒。 */
export function makeApi({ db, sites, isles, slugs = isles, tagNames, now = Date.now, over = async () => false }) {
  const live = new Map(sites.filter((s) => !s.off).map((s) => [s.id, s]));
  const byUrl = new Map(sites.flatMap((s) => [s.url, ...(s.oldUrls || [])].map((u) => [normUrl(u), s])));
  const run = (sql, ...args) => db.prepare(sql).bind(...args);

  async function device(request, create) {
    const old = cookies(request).kt_uid;
    const id = /^[0-9a-f]{32}$/.test(old || '') ? old : create ? randomHex(16) : null;
    return id && { u: await sha256('knowtopia:' + id), cookie: setCookie('kt_uid', id) };
  }

  // 書籤的備份：iPhone 的 Safari 會清掉太久沒互動的網站的 localStorage，伺服器設的 cookie 不會。不進資料庫。
  function getSaved(request) {
    const raw = cookies(request).kt_saved;
    return json(200, { ids: raw ? raw.split('.').filter((id) => /^[a-z0-9-]{1,31}$/.test(id)) : [], play: cookies(request).kt_play || '' });
  }
  async function putSaved(request) {
    const { body, res } = await readJson(request, 65536);
    if (res) return res;
    // 貼紙和小動物，同樣只放在 cookie 裡（格式在 shared/play.js 的 pack）
    if (typeof body.play === 'string' && /^[\w-]{1,3500}$/.test(body.play)) return json(204, null, setCookie('kt_play', body.play));
    if (!Array.isArray(body.ids)) return fail(400, 'bad_request');
    let text = '';
    for (const id of [...new Set(body.ids)].filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,31}$/.test(x)).reverse()) {
      if (text.length + id.length > 3500) break; // cookie 上限約 4 KB，留新的
      text = text ? `${id}.${text}` : id;
    }
    return json(204, null, setCookie('kt_saved', text, text ? YEAR : 0));
  }

  function shown(r) {
    const site = byUrl.get(r.url_norm);
    const base = { id: r.id, url: r.url, created_at: r.created_at };
    if (site && !site.off) return { ...base, state: 'listed', site: site.id, added: site.added };
    if (r.done_at) return { ...base, state: 'off' }; // 上架過，後來下架了
    return { ...base, state: r.state, reason: r.state === 'rejected' ? r.reason : null, decided_at: r.state === 'pending' ? null : r.decided_at };
  }
  async function getRecs(request) {
    const d = await device(request, false);
    if (!d) return json(200, { recs: [] });
    const { results } = await run('SELECT * FROM recs WHERE u = ? ORDER BY created_at DESC LIMIT 50', d.u).all();
    return json(200, { recs: results.map(shown) });
  }
  async function postRec(request) {
    const { body, res } = await readJson(request);
    if (res) return res;
    const url = typeof body.url === 'string' ? body.url.trim() : '', norm = normUrl(url);
    if (!norm || !publicHost(url)) return fail(400, 'bad_url');
    const listed = byUrl.get(norm);
    if (listed && !listed.off) return fail(409, 'listed', { site: listed.id, name: listed.name });
    const note = clean(body.note);
    if (note && chars(note) > NOTE_MAX) return fail(400, 'note_too_long');
    const tags = [...new Set(Array.isArray(body.tags) ? body.tags : [])].filter((t) => tagNames.includes(t));
    const d = await device(request, true), t = now();
    const same = await run('SELECT * FROM recs WHERE u = ? AND url_norm = ?', d.u, norm).first();
    if (same) return json(200, { rec: shown(same), again: true }, d.cookie);
    const count = await run('SELECT COUNT(*) AS total, COALESCE(SUM(u = ?), 0) AS mine FROM recs WHERE created_at > ?', d.u, t - DAY).first();
    if (count.mine >= RECS_PER_DAY || count.total >= ALL_RECS_PER_DAY) return fail(429, 'daily_limit');
    if (await over(request, 'recs', 1)) return fail(429, 'daily_limit');
    // 別人推薦過、已經按了上架的，照那個決定，不用再看一次
    const decided = await run("SELECT main, subs, decided_at FROM recs WHERE url_norm = ? AND state = 'approved' AND done_at IS NULL LIMIT 1", norm).first();
    const row = { id: randomHex(8), u: d.u, url, url_norm: norm, note, tags: JSON.stringify(tags), mine: body.mine === true ? 1 : 0, created_at: t, state: decided ? 'approved' : 'pending', main: null, subs: null, decided_at: null, ...decided };
    // 同一台同時送兩次：唯一索引擋掉第二筆
    await run('INSERT OR IGNORE INTO recs (id, u, url, url_norm, note, tags, mine, created_at, state, main, subs, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      row.id, row.u, row.url, row.url_norm, row.note, row.tags, row.mine, row.created_at, row.state, row.main, row.subs, row.decided_at).run();
    return json(201, { rec: shown(row) }, d.cookie);
  }

  async function postReport(request) {
    const { body, res } = await readJson(request);
    if (res) return res;
    if (!live.has(body.site) || !Object.hasOwn(WHYS, body.why)) return fail(400, 'bad_request');
    const note = clean(body.note);
    if (note && chars(note) > NOTE_MAX) return fail(400, 'note_too_long');
    const d = await device(request, true), t = now();
    const { results } = await run('SELECT u, site, why, note FROM reports WHERE created_at > ?', t - DAY).all();
    const mine = results.filter((r) => r.u === d.u);
    if (mine.some((r) => r.site === body.site && r.why === body.why && r.note === note)) return json(200, { ok: true }, d.cookie);
    if (mine.length >= REPORTS_PER_DAY || results.length >= ALL_RECS_PER_DAY) return fail(429, 'daily_limit');
    if (await over(request, 'reports', 1)) return fail(429, 'daily_limit');
    await run('INSERT INTO reports (id, u, site, why, note, created_at) VALUES (?, ?, ?, ?, ?, ?)', randomHex(8), d.u, body.site, body.why, note, t).run();
    return json(201, { ok: true }, d.cookie);
  }

  /** 從哪一頁進來。沒有這一頁的（打錯網址）是 other；舊版的程式沒有送，記成空的。 */
  function landing(k) {
    if (typeof k !== 'string') return null;
    const [kind, name] = k.split(':');
    return k === 'home' || k === 'my' || (kind === 'tag' && slugs.includes(name)) || (kind === 'site' && live.has(name)) ? k : 'other';
  }
  function cleanEvent(e, ref) {
    if (!e || !KINDS.includes(e.t)) return null;
    if (e.t === 'visit') return { t: 'visit', k: landing(e.k), ref: REFS.includes(ref) ? ref : 'other' };
    if (e.t === 'isle') return isles.includes(e.k) ? { t: e.t, k: e.k, ref: null } : null;
    if (e.t === 'miss') { const q = clean(e.k)?.toLowerCase(); return q ? { t: e.t, k: [...q].slice(0, Q_MAX).join(''), ref: null } : null; }
    if (e.t === 'src') return typeof e.k === 'string' && /^[a-z0-9_-]{1,32}$/.test(e.k) ? { t: e.t, k: e.k, ref: null } : null;
    if (e.t === 'home') return isSketch(e.k) ? { t: e.t, k: e.k, ref: null } : null;
    if (e.t === 'mine') return MINE.includes(e.k) ? { t: e.t, k: e.k, ref: null } : null;
    return live.has(e.k) ? { t: e.t, k: e.k, ref: null } : null;
  }
  async function postEvents(request) {
    const { body, res } = await readJson(request, 8192);
    if (res) return res;
    const rows = (Array.isArray(body.events) ? body.events.slice(0, BATCH) : []).map((e) => cleanEvent(e, body.ref)).filter(Boolean);
    if (!rows.length) return json(204);
    if (await over(request, 'events', rows.length)) return fail(429, 'daily_limit');
    const d = await device(request, true), t = now(), day = twDay(t), dev = body.dev === 'desktop' ? 'desktop' : 'mobile';
    // 今天收了幾筆 = 最大的 id 減掉今天第一筆的 id，兩個都只讀一列
    const sql = `INSERT INTO events (u, t, k, ref, dev, day, at) SELECT ?, ?, ?, ?, ?, ?, ?
      WHERE COALESCE((SELECT MAX(id) FROM events) - (SELECT id FROM events WHERE day = ? ORDER BY id LIMIT 1), 0) < ${EVENTS_PER_DAY}`;
    await db.batch(rows.map((r) => run(sql, d.u, r.t, r.k, r.ref, dev, day, t, day)));
    return json(204, null, d.cookie);
  }

  const routes = {
    'GET /api/saved': getSaved, 'PUT /api/saved': putSaved, 'GET /api/recs': getRecs, 'POST /api/recs': postRec,
    'POST /api/reports': postReport, 'POST /api/events': postEvents,
    // 作者不想要留言的站，在 data/sites.js 寫 talk: false
    ...makeComments({ run, device, over, now, open: (id) => live.has(id) && live.get(id).talk !== false }),
  };
  return async (request) => {
    const handler = routes[`${request.method} ${new URL(request.url).pathname}`];
    if (!handler) return fail(404, 'not_found');
    if (request.method !== 'GET' && !sameOrigin(request)) return fail(403, 'bad_origin');
    try { return await handler(request); } catch (e) { console.error(e?.message || e); return fail(500, 'server'); }
  };
}
