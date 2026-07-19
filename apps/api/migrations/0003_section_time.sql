-- セクションを時間帯(start/end)から単一時刻(time)へ変更
ALTER TABLE sections RENAME COLUMN start TO time;
ALTER TABLE sections DROP COLUMN end;
ALTER TABLE daily_sections RENAME COLUMN start TO time;
ALTER TABLE daily_sections DROP COLUMN end;
