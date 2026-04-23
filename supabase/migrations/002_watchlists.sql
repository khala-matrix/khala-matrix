CREATE TABLE watchlists (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      TEXT         NOT NULL,
  name         TEXT         NOT NULL,
  filter_json  JSONB        NOT NULL,
  last_seen_at TIMESTAMPTZ  DEFAULT NOW(),
  created_at   TIMESTAMPTZ  DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  DEFAULT NOW()
);

CREATE INDEX idx_watchlists_user_id ON watchlists(user_id);
CREATE INDEX idx_topics_created_category ON topics(created_at, category);
