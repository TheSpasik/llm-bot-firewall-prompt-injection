CREATE TABLE IF NOT EXISTS security_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  session_id TEXT,
  user_message TEXT,
  classification TEXT,
  risk_score REAL,
  confidence REAL,
  attack_type TEXT,
  detector TEXT,
  security_mode TEXT,
  reason TEXT,
  action TEXT,
  processing_time_ms INTEGER,
  output_blocked INTEGER,
  blocked INTEGER DEFAULT 0,
  detected_patterns TEXT DEFAULT '[]',
  main_model_called INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS evaluation_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  dataset_size INTEGER,
  selected_methods TEXT,
  filters_json TEXT,
  results_json TEXT,
  duration_ms INTEGER
);

CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS detector_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  detector TEXT,
  error_message TEXT,
  request_context TEXT,
  processing_time_ms INTEGER
);
