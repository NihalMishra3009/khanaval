-- Khanaval PostgreSQL + PostGIS Production Schema
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS messes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  whatsapp_number TEXT NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 4.5,
  review_count INTEGER NOT NULL DEFAULT 0,
  price_per_meal INTEGER NOT NULL,
  monthly_plan_price INTEGER,
  diet TEXT NOT NULL CHECK (diet IN ('veg', 'non-veg', 'both')),
  is_open_now BOOLEAN NOT NULL DEFAULT TRUE,
  lunch_timing TEXT NOT NULL,
  dinner_timing TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messes_location_gist
  ON messes USING GIST (location);

CREATE TABLE IF NOT EXISTS mess_menu_items (
  id TEXT PRIMARY KEY,
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL CHECK (day_key IN ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  meal_slot TEXT NOT NULL CHECK (meal_slot IN ('lunch', 'dinner')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS mess_weekly_schedule (
  mess_id TEXT NOT NULL REFERENCES messes(id) ON DELETE CASCADE,
  day_key TEXT NOT NULL CHECK (day_key IN ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  lunch_open TEXT NOT NULL,
  lunch_close TEXT NOT NULL,
  dinner_open TEXT NOT NULL,
  dinner_close TEXT NOT NULL,
  is_weekly_off BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (mess_id, day_key)
);

CREATE TABLE IF NOT EXISTS whatsapp_sessions (
  session_id TEXT PRIMARY KEY,
  mess_id TEXT REFERENCES messes(id) ON DELETE SET NULL,
  phone TEXT NOT NULL,
  choice TEXT,
  travel_mode TEXT DEFAULT 'driving',
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
