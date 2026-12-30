-- 介紹頁的留言。送出就公開。state：up 看得到、held 有人檢舉先收起來、down 站長拿掉、gone 自己刪掉（text 也清空）。
-- pet：留言的人當時養的小動物，例如 fox-big，沒有養的是 egg。kept_at：站長看過說沒問題，之後再有人檢舉也不會收起來。
CREATE TABLE comments (
  id         TEXT PRIMARY KEY,
  u          TEXT NOT NULL,
  site       TEXT NOT NULL,
  pet        TEXT NOT NULL,
  text       TEXT NOT NULL,
  state      TEXT NOT NULL DEFAULT 'up' CHECK (state IN ('up', 'held', 'down', 'gone')),
  flag_u     TEXT,
  flagged_at INTEGER,
  kept_at    INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX comments_site ON comments (site, created_at);
CREATE INDEX comments_created ON comments (created_at);
