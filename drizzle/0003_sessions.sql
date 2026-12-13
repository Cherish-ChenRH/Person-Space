CREATE TABLE IF NOT EXISTS sessions (
  digest TEXT PRIMARY KEY,
  key_version TEXT NOT NULL,
  expires INTEGER NOT NULL
);
