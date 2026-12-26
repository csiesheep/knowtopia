// 統計。全部在 D1 裡算完，只掃一次事件，Worker 只拿到幾十列（免費方案每次只有 10 毫秒的運算）。
import { DAY, twDay } from './http.js';

export const RANGES = { today: 1, '7d': 7, '30d': 30 };
const CHART = 14;

// 疑似機器人：電腦、直接打網址進來，除了進站和最多看一頁介紹，什麼都沒做。
// D1 一個查詢最多接 5 段 UNION，所以第一段一次放三個數字：k 是點出去的人，n 是來的人。
// 每個站那一段的最後一欄：view 是看過介紹的人，out 是看過介紹、也點出去的人。從卡片就能打開，沒看介紹也會點出去，兩個要分開算。
const SQL = `
WITH e AS MATERIALIZED (SELECT id, u, t, k, ref, dev, day FROM events WHERE day >= ?1),
b AS MATERIALIZED (SELECT u FROM e GROUP BY u HAVING SUM(t NOT IN ('visit', 'view')) = 0 AND SUM(t = 'view') <= 1 AND SUM(dev <> 'desktop') = 0 AND SUM(t = 'visit' AND ref <> 'direct') = 0),
x AS MATERIALIZED (SELECT * FROM e WHERE u NOT IN (SELECT u FROM b)),
r AS MATERIALIZED (SELECT * FROM x WHERE day >= ?2)
SELECT 'who' AS s, COUNT(DISTINCT CASE WHEN t = 'out' THEN u END) AS k, COUNT(DISTINCT u) AS n,
  (SELECT COUNT(DISTINCT u) FROM e WHERE day >= ?2 AND u IN (SELECT u FROM b)) AS bots FROM r
UNION ALL SELECT 'day', day, COUNT(DISTINCT u), 0 FROM x WHERE day >= ?3 GROUP BY day
UNION ALL SELECT 'ref', ref, COUNT(*), 0 FROM (SELECT u, ref, MIN(id) FROM r WHERE t = 'visit' GROUP BY u) GROUP BY ref
UNION ALL SELECT t, k, COUNT(*), COUNT(DISTINCT CASE WHEN t = 'view' OR (t = 'out' AND (u, k) IN (SELECT u, k FROM r WHERE t = 'view')) THEN u END) FROM r WHERE t IN ('view', 'out', 'save', 'isle') GROUP BY t, k
UNION ALL SELECT * FROM (SELECT 'miss', k, COUNT(DISTINCT u) AS n, 0 FROM r WHERE t = 'miss' GROUP BY k ORDER BY n DESC, k LIMIT 8)`;

export async function stats(db, { range, now = Date.now() }) {
  const back = (n) => twDay(now - (n - 1) * DAY), days = RANGES[range];
  const from = back(days), chart = back(CHART);
  const { results } = await db.prepare(SQL).bind(from < chart ? from : chart, from, chart).all();
  const pick = (s) => results.filter((r) => r.s === s), who = pick('who')[0], sum = (s) => pick(s).reduce((a, r) => a + r.n, 0);
  const people = who.n, refs = Object.fromEntries(pick('ref').map((r) => [r.k, r.n]));
  // 範圍的第一天之前就進站、之後還在用的人，這段時間沒有進站紀錄
  const other = people - sum('ref');
  if (other > 0) refs.other = (refs.other || 0) + other;
  const daily = Object.fromEntries(pick('day').map((r) => [r.k, r.n])), sites = {};
  for (const t of ['view', 'out', 'save']) for (const r of pick(t)) { const s = (sites[r.k] ||= { view: 0, out: 0, save: 0, seen: 0, went: 0 }); s[t] = r.n; if (t === 'view') s.seen = r.bots; if (t === 'out') s.went = r.bots; }
  const list = (s) => pick(s).map((r) => ({ k: r.k, n: r.n })).sort((a, b) => b.n - a.n);
  return {
    range, people, bots: who.bots, outPeople: who.k, outs: sum('out'), saves: sum('save'), refs, sites, isles: list('isle'), misses: list('miss'),
    daily: Array.from({ length: CHART }, (_, i) => { const day = back(CHART - i); return { day, n: daily[day] || 0 }; }),
  };
}
