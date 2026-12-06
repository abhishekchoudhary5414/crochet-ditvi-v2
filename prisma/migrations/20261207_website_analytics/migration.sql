CREATE TABLE IF NOT EXISTS analytics_visitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_visitor_id VARCHAR(80) NOT NULL UNIQUE,
  first_seen_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_analytics_visitors_last_seen ON analytics_visitors(last_seen_at DESC);

CREATE TABLE IF NOT EXISTS analytics_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id UUID NOT NULL REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  session_id VARCHAR(80) NOT NULL UNIQUE,
  landing_page TEXT NOT NULL,
  previous_page TEXT,
  referrer TEXT,
  traffic_source VARCHAR(40) NOT NULL DEFAULT 'Direct',
  utm_source VARCHAR(100), utm_medium VARCHAR(100), utm_campaign VARCHAR(100),
  device_type VARCHAR(20) NOT NULL DEFAULT 'Desktop',
  browser VARCHAR(80) NOT NULL DEFAULT 'Unknown',
  operating_system VARCHAR(80) NOT NULL DEFAULT 'Unknown',
  country VARCHAR(100),
  started_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  last_activity_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ(6)
);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor ON analytics_sessions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started ON analytics_sessions(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_source ON analytics_sessions(traffic_source);

CREATE TABLE IF NOT EXISTS analytics_page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id UUID NOT NULL REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES analytics_sessions(id) ON DELETE CASCADE,
  page_url TEXT NOT NULL,
  page_path VARCHAR(500) NOT NULL,
  page_title VARCHAR(300) NOT NULL DEFAULT '',
  referrer TEXT,
  viewed_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  engagement_duration INTEGER NOT NULL DEFAULT 0,
  idempotency_key VARCHAR(160) UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_analytics_page_views_visitor ON analytics_page_views(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_page_views_session ON analytics_page_views(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_page_views_viewed ON analytics_page_views(viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_page_views_path ON analytics_page_views(page_path);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id UUID NOT NULL REFERENCES analytics_visitors(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES analytics_sessions(id) ON DELETE CASCADE,
  event_name VARCHAR(100) NOT NULL,
  page_path VARCHAR(500) NOT NULL,
  event_data JSONB,
  is_conversion BOOLEAN NOT NULL DEFAULT FALSE,
  idempotency_key VARCHAR(160),
  occurred_at TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_analytics_event_idempotency ON analytics_events(idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_occurred ON analytics_events(occurred_at DESC);
ALTER TABLE analytics_page_views ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(160);
CREATE UNIQUE INDEX IF NOT EXISTS uq_analytics_page_view_idempotency ON analytics_page_views(idempotency_key) WHERE idempotency_key IS NOT NULL;
DO $$
BEGIN
  ALTER TABLE analytics_page_views ADD CONSTRAINT uq_analytics_page_view_idempotency UNIQUE (idempotency_key);
EXCEPTION WHEN duplicate_table THEN NULL;
  WHEN duplicate_object THEN NULL;
END $$;
