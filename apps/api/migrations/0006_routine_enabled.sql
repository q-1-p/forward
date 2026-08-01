-- ルーチンを削除せず一時停止できるようにする。無効ルーチンはタスク自動生成の対象外だが、
-- 過去タスクを参照して作った単発タスクの実績を溜める器としても使う
ALTER TABLE routines ADD COLUMN enabled INTEGER NOT NULL DEFAULT 1;
