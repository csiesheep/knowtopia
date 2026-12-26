// 管理頁的 API。登入由 authed() 決定（正式環境是 Access 的登入證明）。
import { normUrl } from '../shared/url.js';
import { NOTE_MAX, REASONS } from '../shared/words.js';
import { DAY, chars, clean, fail, json, readJson, sameOrigin } from './http.js';
import { RANGES, stats } from './stats.js';

export const DEAD_AFTER = 2; // 連續幾天打不開才列出來
const BASE = '/knowtopia/api/', NAME_MAX = 12;

export function makeAdmin({ db, sites, authed, now = Date.now, cached = (key, make) => make() }) {
  const byId = new Map(sites.map((s) => [s.id, s]));
  const byUrl = new Map(sites.flatMap((s) => [s.url, ...(s.oldUrls || [])].map((u) => [normUrl(u), s])));
  const run = (sql, ...args) => db.prepare(sql).bind(...args);
  const about = (id) => ({ site: id, name: byId.get(id)?.name || id, url: byId.get(id)?.url || null });
  const group = (rows, key) => { const m = new Map(); for (const r of rows) m.set(r[key], [...(m.get(r[key]) || []), r]); return [...m.values()]; };

  async function todo() {
    const [recs, reports, health] = (await db.batch([
      run("SELECT * FROM recs WHERE state <> 'rejected' OR decided_at > ? OR url_norm IN (SELECT url_norm FROM recs WHERE state = 'pending') ORDER BY created_at LIMIT 500", now() - 14 * DAY),
      run('SELECT * FROM reports WHERE done_at IS NULL ORDER BY created_at LIMIT 500'),
      run('SELECT * FROM health WHERE fails >= ?', DEAD_AFTER),
    ])).map((r) => r.results);
    return {
      // 同一個網址幾個人推薦都算一件
      recs: group(recs.filter((r) => { const s = byUrl.get(r.url_norm); return !s || s.off; }), 'url_norm').map((rows) => {
        const open = rows.find((r) => r.state === 'pending'), last = rows.filter((r) => r.state !== 'pending').at(-1), r = open || last;
        return {
          url: r.url, url_norm: r.url_norm, people: rows.length, mine: rows.some((x) => x.mine), notes: rows.map((x) => x.note).filter(Boolean),
          tags: [...new Set(rows.flatMap((x) => JSON.parse(x.tags)))], created_at: rows[0].created_at, state: r.state, main: last?.main || null, subs: JSON.parse(last?.subs || '[]'),
          reason: last?.reason || null, before: Boolean(open && last), removed: Boolean(byUrl.get(r.url_norm)?.off),
        };
      }),
      reports: group(reports, 'site').map((rows) => {
        const open = rows.some((r) => !r.act), last = rows.at(-1);
        return { ...about(last.site), items: rows.map((r) => ({ why: r.why, note: r.note, created_at: r.created_at })), act: open ? null : last.act, note: open ? null : last.act_note };
      }),
      broken: health.filter((r) => r.act !== 'none').map((r) => ({ ...about(r.site), days: r.fails, code: r.code, act: r.act, note: r.act_note })),
    };
  }

  async function decideRec(body) {
    const name = (s) => { const t = clean(s); return t && chars(t) <= NAME_MAX ? t : null; };
    if (typeof body.url_norm !== 'string') return null;
    if (body.act === 'reset') return run("UPDATE recs SET state = 'pending', main = NULL, subs = NULL, reason = NULL, decided_at = NULL WHERE url_norm = ?", body.url_norm);
    if (body.act === 'approve') {
      const main = name(body.main), subs = (Array.isArray(body.subs) ? body.subs : []).map(name);
      if (!main || subs.includes(null) || subs.length > 4) return null;
      return run("UPDATE recs SET state = 'approved', main = ?, subs = ?, reason = NULL, decided_at = ? WHERE url_norm = ?", main, JSON.stringify([...new Set(subs)].filter((s) => s !== main)), now(), body.url_norm);
    }
    if (body.act === 'reject' && Object.hasOwn(REASONS, body.reason)) return run("UPDATE recs SET state = 'rejected', main = NULL, subs = NULL, reason = ?, decided_at = ? WHERE url_norm = ?", body.reason, now(), body.url_norm);
    return null;
  }
  // 回報和打不開的站：fix 下次更新時修改、off 下次更新時下架、none 不用處理、reset 改回還沒決定
  function decide(table, body) {
    const act = { fix: 'fix', off: 'off', none: 'none', reset: null }[body.act], note = clean(body.note);
    if (act === undefined || typeof body.site !== 'string' || (note && chars(note) > NOTE_MAX)) return null;
    const t = act ? now() : null;
    return table === 'reports'
      ? run('UPDATE reports SET act = ?, act_note = ?, acted_at = ?, done_at = ? WHERE site = ? AND done_at IS NULL', act, note, t, act === 'none' ? t : null, body.site)
      : run('UPDATE health SET act = ?, act_note = ?, acted_at = ? WHERE site = ?', act, note, t, body.site);
  }

  return async (request) => {
    const url = new URL(request.url), what = url.pathname.slice(BASE.length);
    if (!(await authed(request))) return fail(401, 'unauthorized');
    try {
      if (request.method === 'GET' && what === 'stats') {
        const range = url.searchParams.get('range') || '7d';
        if (!Object.hasOwn(RANGES, range)) return fail(400, 'bad_request');
        return json(200, await cached(`${url.origin}${BASE}_cache/${range}`, () => stats(db, { range, now: now() })));
      }
      if (request.method === 'GET' && what === 'todo') return json(200, await todo());
      if (request.method === 'POST' && ['recs', 'reports', 'broken'].includes(what)) {
        if (!sameOrigin(request)) return fail(403, 'bad_origin');
        const { body, res } = await readJson(request);
        if (res) return res;
        const job = what === 'recs' ? await decideRec(body) : decide(what, body);
        if (!job) return fail(400, 'bad_request');
        await job.run();
        return json(200, await todo());
      }
      return fail(404, 'not_found');
    } catch (e) { console.error(e?.message || e); return fail(500, 'server'); }
  };
}
