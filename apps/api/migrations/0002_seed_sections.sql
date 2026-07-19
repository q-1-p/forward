-- 初期セクション（モバイルの仮データと同一ID。既存環境でも安全に再実行可能）
INSERT OR IGNORE INTO sections (id, name, start, end) VALUES
  ('section-morning', '午前', '06:00', '12:00'),
  ('section-noon', '昼', '12:00', '17:30'),
  ('section-evening', '夕方', '17:30', '21:30'),
  ('section-night', '夜', '21:30', '23:59');
