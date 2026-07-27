-- 頻度をtype+曜日の2カラムから、JSON1カラム（x日おき・第N曜日などを表現可能）へ変更
-- routinesを作り直すとtasks/skipped_routine_tasksからの参照が壊れる（defer_foreign_keysは文をまたいで効かない）ため、カラム操作のみで移行する
ALTER TABLE routines ADD COLUMN frequency TEXT NOT NULL DEFAULT '{"type":"daily"}';

UPDATE routines
SET frequency = CASE
  WHEN frequency_type = 'weekly'
    THEN '{"type":"weekly","daysOfWeek":' || COALESCE(frequency_days_of_week, '[]') || '}'
  ELSE '{"type":"daily"}'
END;

ALTER TABLE routines DROP COLUMN frequency_type;
ALTER TABLE routines DROP COLUMN frequency_days_of_week;
