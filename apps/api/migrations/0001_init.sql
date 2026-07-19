CREATE TABLE sections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  start TEXT NOT NULL,
  end TEXT NOT NULL
);

CREATE TABLE daily_sections (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL REFERENCES sections(id),
  date TEXT NOT NULL,
  start TEXT NOT NULL,
  end TEXT NOT NULL
);

CREATE UNIQUE INDEX idx_daily_sections_section_date ON daily_sections(section_id, date);
CREATE INDEX idx_daily_sections_date ON daily_sections(date);

CREATE TABLE routines (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL REFERENCES sections(id),
  name TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  scheduled_start_time TEXT NOT NULL,
  frequency_type TEXT NOT NULL CHECK (frequency_type IN ('daily', 'weekly')),
  frequency_days_of_week TEXT
);

CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  routine_id TEXT REFERENCES routines(id),
  daily_section_id TEXT NOT NULL REFERENCES daily_sections(id),
  "order" INTEGER NOT NULL,
  title TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  started_at TEXT,
  finished_at TEXT,
  is_irregular INTEGER
);

CREATE INDEX idx_tasks_daily_section_order ON tasks(daily_section_id, "order");
CREATE INDEX idx_tasks_routine ON tasks(routine_id);
