-- 削除済みルーチンタスクを記録し、リロード時の再生成を防ぐ
CREATE TABLE skipped_routine_tasks (
  daily_section_id TEXT NOT NULL REFERENCES daily_sections(id),
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  PRIMARY KEY (daily_section_id, routine_id)
);
