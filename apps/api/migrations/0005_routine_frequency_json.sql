-- 頻度をtype+曜日の2カラムから、JSON1カラム（x日おき・第N曜日などを表現可能）へ変更
-- routinesを作り直すため、tasks/skipped_routine_tasksからの参照チェックはトランザクション終端まで遅延させる
PRAGMA defer_foreign_keys = on;

CREATE TABLE routines_new (
  id TEXT PRIMARY KEY,
  section_id TEXT NOT NULL REFERENCES sections(id),
  name TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL,
  scheduled_start_time TEXT NOT NULL,
  frequency TEXT NOT NULL
);

INSERT INTO routines_new
SELECT
  id,
  section_id,
  name,
  estimated_minutes,
  scheduled_start_time,
  CASE
    WHEN frequency_type = 'weekly'
      THEN '{"type":"weekly","daysOfWeek":' || COALESCE(frequency_days_of_week, '[]') || '}'
    ELSE '{"type":"daily"}'
  END
FROM routines;

DROP TABLE routines;
ALTER TABLE routines_new RENAME TO routines;
