// 統計。全部在 D1 裡算完，Worker 只拿到幾十列（免費方案每次只有 10 毫秒的運算）。
// 要知道誰是第一次來，每次都得把 90 天的事件讀一遍；管理頁有快取 5 分鐘，不會一直讀。
import { DAY, twDay } from './http.js';

export const RANGES = { today: 1, '7d': 7, '30d': 30 };
const CHART = { today: 14, '7d': 14, '30d': 30 }; // 每天幾人那張圖畫幾天

// ?1 這段時間的第一天、?2 前一段的第一天、?3 前一段算到幾點（跟現在一樣的時刻，才比得起來）、?4 圖上的第一天、?5 ?6 這段和前一段開始的時間、
// ?7 折線一格多長、?8 ?9 算「隔天又回來」的人，第一次來是從哪天到哪天。
// p 每個人哪天第一次來、是不是疑似機器人（電腦、直接打網址進來，除了進站和最多看一頁介紹，什麼都沒做）。
// c 這段時間第一次來的人：第一天有沒有玩我的島（known：那天已經開始記了）、隔天有沒有回來。
// x 真人的事件；w 是 1 這段時間、0 前一段到同一時刻、空的 其他。f 每個人第一次進站的那一筆。g 每個人做了什麼。
// D1 一個查詢最多接 5 段 UNION，所以每個數字各是一欄 JSON。
const SQL = `
WITH p AS MATERIALIZED (
  SELECT u, MIN(day) AS first, SUM(NOT (t IN ('visit', 'view', 'src') OR (t = 'mine' AND k = 'open'))) = 0 AND SUM(t = 'view') <= 1 AND SUM(dev <> 'desktop') = 0 AND SUM(t = 'visit' AND ref <> 'direct') = 0 AS bot,
    MIN(CASE WHEN t = 'mine' THEN day END) AS mine
  FROM events GROUP BY u),
x AS MATERIALIZED (
  SELECT e.*, CASE WHEN day >= ?1 THEN 1 WHEN day >= ?2 AND at <= ?3 THEN 0 END AS w FROM events e WHERE day >= MIN(?2, ?4) AND u NOT IN (SELECT u FROM p WHERE bot)),
f AS MATERIALIZED (SELECT w, u, ref, k, MIN(id) FROM x WHERE w IS NOT NULL AND t = 'visit' GROUP BY w, u),
g AS MATERIALIZED (
  SELECT x.w, x.u, MIN(at) AS at, MAX(dev) AS dev, COUNT(DISTINCT CASE WHEN t = 'out' THEN k END) AS sites, SUM(t = 'out') AS outs FROM x WHERE w IS NOT NULL GROUP BY x.w, x.u),
c AS MATERIALIZED (
  SELECT x.u, first > (SELECT MIN(mine) FROM p) AS known, MAX(day = first AND t = 'mine' AND k <> 'open') AS played, MAX(day = date(first, '+1 day')) AS back
  FROM x CROSS JOIN p ON p.u = x.u WHERE first BETWEEN ?8 AND ?9 GROUP BY x.u)
SELECT
  (SELECT MIN(day) FROM events) AS since,
  (SELECT COUNT(DISTINCT u) FROM events WHERE day >= ?1 AND u IN (SELECT u FROM p WHERE bot)) AS bots,
  (SELECT json_group_array(json_object('w', w, 'people', a, 'fresh', b, 'open', c, 'two', d, 'outs', e)) FROM (
    SELECT w, COUNT(*) AS a, SUM(first >= CASE w WHEN 1 THEN ?1 ELSE ?2 END) AS b, SUM(sites > 0) AS c, SUM(sites > 1) AS d, SUM(outs) AS e FROM g JOIN p USING (u) GROUP BY w)) AS sums,
  (SELECT json_group_array(json_object('known', known, 'played', played, 'base', a, 'back', b)) FROM (SELECT known, played, COUNT(*) AS a, SUM(back) AS b FROM c GROUP BY known, played)) AS stay,
  (SELECT MIN(mine) FROM p) AS mined,
  (SELECT json_group_array(json_object('w', w, 'k', k, 'n', n)) FROM (SELECT w, k, COUNT(DISTINCT u) AS n FROM x WHERE w IS NOT NULL AND t = 'mine' GROUP BY w, k)) AS mine,
  (SELECT json_group_object(v, n) FROM (
    SELECT j.value AS v, COUNT(*) AS n FROM (SELECT u, k, MAX(id) FROM x WHERE w = 1 AND t = 'home' GROUP BY u) h, json_each('["' || REPLACE(h.k, '+', '","') || '"]') j GROUP BY v)) AS homes,
  (SELECT json_group_array(json_object('w', w, 'i', i, 'n', n)) FROM (
    SELECT 1 AS w, CAST((at - ?5) / ?7 AS INT) AS i, COUNT(*) AS n FROM g WHERE w = 1 GROUP BY i
    UNION ALL SELECT 0, i, COUNT(*) FROM (SELECT CAST((MIN(at) - ?6) / ?7 AS INT) AS i FROM x WHERE day >= ?2 AND day < ?1 GROUP BY u) GROUP BY i)) AS line,
  (SELECT json_group_object(day, n) FROM (SELECT day, COUNT(DISTINCT u) AS n FROM x WHERE day >= ?4 GROUP BY day)) AS daily,
  (SELECT json_group_array(json_object('w', w, 'ref', ref, 'dev', dev, 'n', n, 'open', o)) FROM (
    SELECT g.w, COALESCE(f.ref, 'other') AS ref, g.dev, COUNT(*) AS n, SUM(sites > 0) AS o FROM g LEFT JOIN f ON f.w = g.w AND f.u = g.u GROUP BY 1, 2, 3)) AS refs,
  (SELECT json_group_array(json_object('k', k, 'n', n, 'open', o)) FROM (
    SELECT f.k, COUNT(*) AS n, SUM(sites > 0) AS o FROM f JOIN g ON g.w = 1 AND g.u = f.u WHERE f.w = 1 AND f.k IS NOT NULL GROUP BY f.k ORDER BY n DESC, f.k LIMIT 8)) AS pages,
  (SELECT json_group_array(json_object('k', k, 'n', n, 'open', o)) FROM (
    SELECT s.k, COUNT(*) AS n, SUM(sites > 0) AS o FROM (SELECT u, k, MIN(id) FROM x WHERE w = 1 AND t = 'src' GROUP BY u) s JOIN g ON g.w = 1 AND g.u = s.u GROUP BY s.k ORDER BY n DESC, s.k LIMIT 10)) AS srcs,
  (SELECT json_group_object(k, json_object('view', a, 'out', b, 'save', c, 'seen', d, 'went', e)) FROM (
    SELECT k, SUM(t = 'view') AS a, SUM(t = 'out') AS b, SUM(t = 'save') AS c, COUNT(DISTINCT CASE WHEN t = 'view' THEN u END) AS d,
      COUNT(DISTINCT CASE WHEN t = 'out' AND (u, k) IN (SELECT u, k FROM x WHERE w = 1 AND t = 'view') THEN u END) AS e FROM x WHERE w = 1 AND t IN ('view', 'out', 'save') GROUP BY k)) AS sites,
  (SELECT json_group_array(json_object('t', t, 'k', k, 'n', n)) FROM (
    SELECT t, k, COUNT(DISTINCT u) AS n, ROW_NUMBER() OVER (PARTITION BY t ORDER BY COUNT(DISTINCT u) DESC, k) AS nth FROM x WHERE w = 1 AND t IN ('isle', 'miss') GROUP BY t, k) WHERE t <> 'miss' OR nth <= 8) AS taps`;

/** 每一格新來幾人 → 到那一格為止一共幾人。 */
const pile = (rows, n) => { const by = new Map(rows.map((r) => [r.i, r.n])); let all = 0; return Array.from({ length: n }, (_, i) => (all += by.get(i) || 0)); };

export async function stats(db, { range, now = Date.now() }) {
  const days = RANGES[range], today = twDay(now), back = (n) => twDay(now - n * DAY), midnight = (day) => Date.parse(day + 'T00:00:00+08:00');
  const from = back(days - 1), before = back(2 * days - 1), chart = CHART[range], step = days === 1 ? 3600e3 : DAY, cells = days === 1 ? 24 : days;
  // 今天才來的還沒有隔天。看「今天」的時候，算昨天第一次來的人今天回來了沒
  const cohort = days === 1 ? [back(1), back(1)] : [from, back(1)];
  const row = await db.prepare(SQL).bind(from, before, now - days * DAY, back(chart - 1), midnight(from), midnight(before), step, ...cohort).first();
  const got = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, ['since', 'bots', 'mined'].includes(k) ? v : JSON.parse(v)]));
  const sum = (w) => { const { w: _, ...s } = got.sums.find((r) => r.w === w) || { people: 0, fresh: 0, open: 0, two: 0, outs: 0 }; return s; };
  const fair = !!got.since && got.since <= before; // 前一段還沒開站，或只開了一半，不能比
  const both = (rows) => rows.reduce((a, r) => ({ base: a.base + r.base, back: a.back + r.back }), { base: 0, back: 0 });
  // 我的島從 2026-12-28 下午開始記，那天不完整，所以要比那天晚才能比
  const kept = got.stay.filter((r) => r.known), fairMine = fair && !!got.mined && got.mined < before, homes = (kind) => Object.entries(got.homes).filter(([k]) => k.startsWith(kind + ':')).map(([k, n]) => ({ k: k.slice(2), n })).sort((a, b) => b.n - a.n);
  const mine = (w) => Object.fromEntries(got.mine.filter((r) => r.w === w).map((r) => [r.k, r.n]));
  const taps = (t) => got.taps.filter((r) => r.t === t).map(({ k, n }) => ({ k, n })).sort((a, b) => b.n - a.n);
  const refs = got.refs.filter((r) => r.w).map(({ ref, dev, n, open }) => ({ ref, dev, n, open, was: fair ? got.refs.find((o) => !o.w && o.ref === ref && o.dev === dev)?.n || 0 : null }));
  const at = (now - midnight(from)) / step, line = (w, n) => pile(got.line.filter((r) => r.w === w), n);
  return {
    range, ...sum(1), bots: got.bots, was: fair ? sum(0) : null, back: both(got.stay),
    line: { from, before, cells, at, now: line(1, Math.floor(at) + 1), was: fair ? line(0, cells) : null },
    daily: Array.from({ length: chart }, (_, i) => { const day = back(chart - 1 - i); return { day, n: got.daily[day] || 0 }; }), today,
    refs: refs.sort((a, b) => b.n - a.n), pages: got.pages, srcs: got.srcs, sites: got.sites, isles: taps('isle'), misses: taps('miss'), 
    mine: { did: mine(1), was: fairMine ? mine(0) : null, pets: homes('p'), sizes: homes('s'), things: homes('t'), stay: { played: both(kept.filter((r) => r.played)), not: both(kept.filter((r) => !r.played)) } },
  };
}
