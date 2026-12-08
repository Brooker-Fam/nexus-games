-- Kitty Care "your cat isn't happy" emails. One row per signed-in player who
-- turned alerts on. The game itself lives in localStorage; the page reports
-- the cat's bars here so the hourly cron can work out when the cat turns
-- unhappy while the player is away.
CREATE TABLE IF NOT EXISTS catcare_alert (
  user_id TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  cat_name TEXT NOT NULL,
  stats JSONB NOT NULL,
  rates JSONB NOT NULL,
  saved_at TIMESTAMPTZ NOT NULL,
  unhappy_at TIMESTAMPTZ NOT NULL,
  last_emailed_at TIMESTAMPTZ,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catcare_alert_due ON catcare_alert(unhappy_at) WHERE enabled;
