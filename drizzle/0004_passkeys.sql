CREATE TABLE IF NOT EXISTS owner_security (
  version TEXT PRIMARY KEY,
  handle TEXT NOT NULL UNIQUE,
  key_disabled INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS passkeys (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  label TEXT NOT NULL,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL,
  created INTEGER NOT NULL,
  last_used INTEGER
);
CREATE TABLE IF NOT EXISTS passkey_challenges (
  ticket TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  purpose TEXT NOT NULL,
  owner_session TEXT NOT NULL,
  challenge TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS passkey_expiry ON passkey_challenges(expires);
CREATE TABLE IF NOT EXISTS owner_proofs (
  session_id TEXT PRIMARY KEY REFERENCES sessions(digest) ON DELETE CASCADE,
  method TEXT NOT NULL,
  credential_id TEXT,
  verified_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS recovery_codes (
  digest TEXT PRIMARY KEY,
  version TEXT NOT NULL
);
