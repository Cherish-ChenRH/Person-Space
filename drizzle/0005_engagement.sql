CREATE TABLE IF NOT EXISTS post_views (
  post_id TEXT PRIMARY KEY REFERENCES posts(id),
  views INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS post_readers (
  post_id TEXT NOT NULL REFERENCES posts(id),
  reader TEXT NOT NULL,
  liked INTEGER NOT NULL DEFAULT 0 CHECK(liked IN (0,1)),
  PRIMARY KEY(post_id,reader)
);
CREATE INDEX IF NOT EXISTS liked_posts ON post_readers(post_id) WHERE liked=1;

CREATE TABLE IF NOT EXISTS post_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id TEXT NOT NULL REFERENCES posts(id),
  reader TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  created TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','hidden'))
);
CREATE INDEX IF NOT EXISTS post_discussion ON post_comments(post_id,state,id);
CREATE INDEX IF NOT EXISTS comment_queue ON post_comments(state,id);
CREATE INDEX IF NOT EXISTS comment_cooldown ON post_comments(post_id,reader,created);
