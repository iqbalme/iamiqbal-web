-- Inbox brief proyek rakit
CREATE TABLE IF NOT EXISTS messages (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT    NOT NULL,
  project_type TEXT    NOT NULL,
  message      TEXT    NOT NULL,
  contact      TEXT,
  status       TEXT    NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read')),
  source       TEXT,
  user_agent   TEXT,
  ip_hash      TEXT,
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  read_at      TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_status_created
  ON messages (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_created
  ON messages (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_ip
  ON messages (ip_hash, created_at DESC);
