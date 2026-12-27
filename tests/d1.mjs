// 測試用：把 node 內建的 SQLite 包成 D1 的樣子。
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const dir = path.join(import.meta.dirname, '../migrations');
export function fakeD1() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(path.join(dir, f), 'utf8'));
  const go = (sql, args) => {
    if (args.includes(undefined)) throw new Error('D1_TYPE_ERROR: undefined');
    if ((sql.match(/\bUNION\b/g) || []).length > 4) throw new Error('D1_ERROR: too many terms in compound SELECT'); // D1 最多 5 段，一般的 SQLite 沒有這個上限
    const s = db.prepare(sql);
    if (s.columns().length) return { results: s.all(...args).map((r) => ({ ...r })), meta: {} };
    return { results: [], meta: { changes: Number(s.run(...args).changes) } };
  };
  const stmt = (sql, args = []) => ({
    sql, args, bind: (...a) => stmt(sql, a), run: async () => go(sql, args), all: async () => go(sql, args),
    first: async () => go(sql, args).results[0] ?? null,
  });
  return {
    prepare: (sql) => stmt(sql),
    async batch(list) { db.exec('BEGIN'); try { const out = list.map((s) => go(s.sql, s.args)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } },
    rows: (sql, ...args) => db.prepare(sql).all(...args).map((r) => ({ ...r })),
  };
}
