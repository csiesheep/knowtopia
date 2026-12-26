-- 知識烏托邦的 D1 knowtopia。u = 裝置代號的 SHA-256；不存原本的代號、IP、姓名、email。時間是毫秒。
-- act：使用者在管理頁按的決定；done_at：那個決定已經隨網站更新做完（推薦是已經上架）。

CREATE TABLE recs (
  id         TEXT PRIMARY KEY,
  u          TEXT NOT NULL,
  url        TEXT NOT NULL,
  url_norm   TEXT NOT NULL,
  note       TEXT,
  tags       TEXT NOT NULL DEFAULT '[]',
  mine       INTEGER NOT NULL DEFAULT 0,
  state      TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'rejected')),
  main       TEXT,
  subs       TEXT,
  reason     TEXT,
  created_at INTEGER NOT NULL,
  decided_at INTEGER,
  done_at    INTEGER
);
CREATE UNIQUE INDEX recs_u_url ON recs (u, url_norm);
CREATE INDEX recs_url ON recs (url_norm);
CREATE INDEX recs_created ON recs (created_at);

CREATE TABLE reports (
  id         TEXT PRIMARY KEY,
  u          TEXT NOT NULL,
  site       TEXT NOT NULL,
  why        TEXT NOT NULL,
  note       TEXT,
  created_at INTEGER NOT NULL,
  act        TEXT CHECK (act IN ('fix', 'off', 'none')),
  act_note   TEXT,
  acted_at   INTEGER,
  done_at    INTEGER
);
CREATE INDEX reports_created ON reports (created_at);

-- 一個站一列，記連續幾天打不開
CREATE TABLE health (
  site     TEXT PRIMARY KEY,
  fails    INTEGER NOT NULL DEFAULT 0,
  code     TEXT,
  day      TEXT NOT NULL,
  act      TEXT CHECK (act IN ('fix', 'off', 'none')),
  act_note TEXT,
  acted_at INTEGER
);

-- t：visit 進站、view 看介紹、out 打開站、save 加書籤、isle 首頁點島、miss 搜不到。k：站的 id、島的代號，或搜的字。
-- 只建一個索引：整個帳號的 D1 每天能寫的列數有限，每個索引都多寫一列。
CREATE TABLE events (
  id  INTEGER PRIMARY KEY,
  u   TEXT NOT NULL,
  t   TEXT NOT NULL,
  k   TEXT,
  ref TEXT,
  dev TEXT NOT NULL,
  day TEXT NOT NULL,
  at  INTEGER NOT NULL
);
CREATE INDEX events_day ON events (day);
