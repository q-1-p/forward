-- セクションはIDを持たず時刻をキーにする。ルーチンの配置も時刻基準になるため、
-- routines.section_id と daily_sections.section_id の紐付けを廃止する。
-- daily_sectionsは生成時点のname/timeのスナップショットとして自立させる
-- （生成済み当日分に翌日以降の変更を反映しない方針は維持）。

-- daily_sections: 先に旧sections(id主キー)からnameをスナップショットする
-- 注意: DROP TABLE sections より前に子側のFK列をすべて落とすこと。
-- routines.section_id が残っていると外部キー制約でDROP TABLEが失敗する
-- routines: 配置はscheduled_start_time基準になるためsection_idを廃止
ALTER TABLE routines DROP COLUMN section_id;

ALTER TABLE daily_sections ADD COLUMN name TEXT NOT NULL DEFAULT '';
UPDATE daily_sections SET name = (
  SELECT name FROM sections WHERE sections.id = daily_sections.section_id
);
-- マスタにない行（削除済みセクション）は時刻を見出しにする
UPDATE daily_sections SET name = time WHERE name = '';
DROP INDEX IF EXISTS idx_daily_sections_section_date;
ALTER TABLE daily_sections DROP COLUMN section_id;
CREATE UNIQUE INDEX idx_daily_sections_date_time ON daily_sections(date, time);

-- sections: timeを主キー化
CREATE TABLE sections_new (time TEXT PRIMARY KEY, name TEXT NOT NULL);
INSERT OR IGNORE INTO sections_new (time, name) SELECT time, name FROM sections;
DROP TABLE sections;
ALTER TABLE sections_new RENAME TO sections;
