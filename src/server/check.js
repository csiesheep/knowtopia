// 每天早上打開每個站看看，順便刪掉 90 天前的事件和拿掉的留言、把已經上架的推薦結案。
import { normUrl } from '../shared/url.js';
import { DAY, twDay } from './http.js';

export const PER_RUN = 25;  // 免費方案一次最多 50 個對外連線，轉址也算，留一半
export const KEEP_DAYS = 90;

/** 打不開 → 代號；打得開、或只是擋機器人（403、429…）→ null。 */
async function trouble(url, fetcher) {
  try {
    const r = await fetcher(url, { redirect: 'follow', headers: { 'user-agent': 'KnowtopiaLinkCheck/1.0 (+https://knowtopia.csiesheep.com/)' }, signal: AbortSignal.timeout(20000) });
    await r.body?.cancel();
    return r.status === 404 || r.status === 410 || r.status >= 500 ? String(r.status) : null;
  } catch { return 'unreachable'; }
}

export async function checkLinks(db, sites, { fetch: fetcher = fetch, now = Date.now() } = {}) {
  const day = twDay(now);
  const { results } = await db.prepare('SELECT site, fails, day FROM health').bind().all();
  const old = new Map(results.map((r) => [r.site, r]));
  // 今天查過的跳過；最久沒查的先查
  const todo = sites.filter((s) => !s.off && old.get(s.id)?.day !== day).sort((a, b) => ((old.get(a.id)?.day || '') < (old.get(b.id)?.day || '') ? -1 : 1)).slice(0, PER_RUN);
  const found = await Promise.all(todo.map(async (s) => [s.id, await trouble(s.url, fetcher)]));
  const jobs = found.map(([id, code]) => (code
    ? db.prepare('INSERT INTO health (site, fails, code, day) VALUES (?1, 1, ?2, ?3) ON CONFLICT (site) DO UPDATE SET fails = fails + 1, code = ?2, day = ?3').bind(id, code, day)
    // 恢復了就全部清掉，包括之前按的決定；之後又壞會重新出現
    : db.prepare('INSERT INTO health (site, fails, day) VALUES (?1, 0, ?2) ON CONFLICT (site) DO UPDATE SET fails = 0, code = NULL, day = ?2, act = NULL, act_note = NULL, acted_at = NULL').bind(id, day)));
  jobs.push(db.prepare('DELETE FROM events WHERE day < ?').bind(twDay(now - KEEP_DAYS * DAY)));
  jobs.push(db.prepare("DELETE FROM comments WHERE state IN ('down', 'gone') AND created_at < ?").bind(now - KEEP_DAYS * DAY)); // 拿掉的留言不用一直留著
  // 結案之後，就算那個站以後下架了，也不會再跑回「等著上架」
  const urls = sites.filter((s) => !s.off).flatMap((s) => [s.url, ...(s.oldUrls || [])]).map(normUrl);
  jobs.push(db.prepare("UPDATE recs SET state = 'approved', decided_at = COALESCE(decided_at, ?1), done_at = ?1 WHERE done_at IS NULL AND url_norm IN (SELECT value FROM json_each(?2))").bind(now, JSON.stringify(urls)));
  await db.batch(jobs);
  return Object.fromEntries(found);
}
