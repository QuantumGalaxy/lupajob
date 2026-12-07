-- Anonymous salary shares. Create once:  npx wrangler d1 execute lupajob --remote --file=worker/schema.sql
CREATE TABLE IF NOT EXISTS shares (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  created   TEXT    NOT NULL,            -- date only (YYYY-MM-DD), no time, to avoid identifying people
  country   TEXT    NOT NULL,            -- US | CA | IN | MX
  role_key  TEXT    NOT NULL,            -- grouped role, e.g. "data analyst"
  level     TEXT    NOT NULL,            -- intern | entry | mid | senior | lead
  city      TEXT,
  company   TEXT,                        -- optional; only shown when 5+ people shared for it
  years     INTEGER,
  annual    INTEGER NOT NULL,            -- yearly amount in local currency
  kind      TEXT    NOT NULL,            -- base | ctc (India) | total
  work      TEXT,                        -- onsite | hybrid | remote
  ip_hash   TEXT    NOT NULL             -- salted hash, only used for rate limiting
);
CREATE INDEX IF NOT EXISTS idx_role ON shares (country, role_key);
CREATE INDEX IF NOT EXISTS idx_ip ON shares (ip_hash, created);
