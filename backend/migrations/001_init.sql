CREATE TABLE IF NOT EXISTS job_sites (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  work_type TEXT NOT NULL,
  location_label TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  timezone TEXT NOT NULL,
  country TEXT,
  admin1 TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS forecast_cache (
  site_id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  FOREIGN KEY (site_id) REFERENCES job_sites(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_job_sites_work_type ON job_sites (work_type);
