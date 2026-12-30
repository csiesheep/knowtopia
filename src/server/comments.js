// 介紹頁的留言：送出就公開，有人檢舉就先收起來，等站長決定。
import { PETS } from '../shared/play.js';
import { COMMENT_MAX } from '../shared/words.js';
import { DAY, chars, clean, fail, json, randomHex, readJson, twDay } from './http.js';
import { problem, tidy } from './wording.js';

export const COMMENTS_PER_DAY = 5, FLAGS_PER_DAY = 5; // 一台裝置；同一個站一天一則
export const ALL_COMMENTS_PER_DAY = 300;              // 全站
const SHOW = 100;                                     // 一個站最多拿最新的幾則
const FACES = new Set(['egg', ...Object.keys(PETS).flatMap((k) => [`${k}-baby`, `${k}-big`])]);

/** open(site)：這個站現在能不能留言。 */
export function makeComments({ run, device, over, now, open }) {
  const shown = (r, u) => ({ id: r.id, pet: r.pet, text: r.text, at: r.created_at, ...(r.u === u && { mine: true }), ...(r.state === 'held' && { held: true }) });

  async function list(request) {
    const site = new URL(request.url).searchParams.get('site');
    if (!open(site)) return json(200, { comments: [] });
    const u = (await device(request, false))?.u || '';
    // 被檢舉的，只有寫的人自己看得到
    const { results } = await run("SELECT id, u, pet, text, state, created_at FROM comments WHERE site = ? AND (state = 'up' OR (state = 'held' AND u = ?)) ORDER BY created_at DESC, id LIMIT ?", site, u, SHOW).all();
    return json(200, { comments: results.map((r) => shown(r, u)) });
  }

  async function add(request) {
    const { body, res } = await readJson(request);
    if (res) return res;
    if (typeof body.site !== 'string' || !open(body.site)) return fail(403, 'off');
    const text = tidy(clean(body.text) || ''), pet = FACES.has(body.pet) ? body.pet : 'egg';
    if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text)) return fail(400, 'empty');
    if (chars(text) > COMMENT_MAX) return fail(400, 'too_long');
    const bad = problem(text);
    if (bad) return fail(400, bad);
    const d = await device(request, true), t = now(), today = Date.parse(twDay(t) + 'T00:00:00+08:00');
    const { results } = await run('SELECT id, u, site, pet, text, state, created_at FROM comments WHERE created_at >= ?', today).all();
    const mine = results.filter((r) => r.u === d.u), here = mine.filter((r) => r.site === body.site && r.state !== 'gone');
    const same = here.find((r) => r.text === text && r.state === 'up'); // 沒收到回覆又送一次
    if (same) return json(200, { comment: shown(same, d.u) }, d.cookie);
    if (here.length) return fail(429, 'again');
    if (mine.length >= COMMENTS_PER_DAY || results.length >= ALL_COMMENTS_PER_DAY || await over(request, 'comments', 1)) return fail(429, 'daily_limit');
    const row = { id: randomHex(8), u: d.u, site: body.site, pet, text, state: 'up', created_at: t };
    await run('INSERT INTO comments (id, u, site, pet, text, created_at) VALUES (?, ?, ?, ?, ?, ?)', row.id, row.u, row.site, row.pet, row.text, t).run();
    return json(201, { comment: shown(row, d.u) }, d.cookie);
  }

  /** 檢舉：先收起來。站長看過說沒問題的，不再收。 */
  async function flag(request) {
    const { body, res } = await readJson(request);
    if (res) return res;
    if (typeof body.id !== 'string') return fail(400, 'bad_request');
    const d = await device(request, true), t = now();
    const { n } = await run('SELECT COUNT(*) AS n FROM comments WHERE flag_u = ? AND flagged_at > ?', d.u, t - DAY).first();
    if (n >= FLAGS_PER_DAY || await over(request, 'flags', 1)) return fail(429, 'daily_limit');
    await run("UPDATE comments SET state = 'held', flag_u = ?, flagged_at = ? WHERE id = ? AND state = 'up' AND kept_at IS NULL AND u <> ?", d.u, t, body.id, d.u).run();
    return json(204, null, d.cookie);
  }

  /** 刪掉自己的：字真的清空，只留「今天寫過一則」。 */
  async function gone(request) {
    const { body, res } = await readJson(request);
    if (res) return res;
    const d = await device(request, false);
    if (!d || typeof body.id !== 'string') return fail(400, 'bad_request');
    await run("UPDATE comments SET state = 'gone', text = '' WHERE id = ? AND u = ?", body.id, d.u).run();
    return json(204);
  }
  return { 'GET /api/comments': list, 'POST /api/comments': add, 'POST /api/comments/flag': flag, 'POST /api/comments/gone': gone };
}
