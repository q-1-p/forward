import { ensureDailySections } from "./ensure-daily-sections.js";
import type { TaskRow } from "./rows.js";

// イレギュラーを除いた完了実績の平均（分）。0分にならないよう最低1分、実績がなければNULL
const averageActualMinutes = (table: string) =>
  `SELECT MAX(1, CAST(ROUND(AVG((julianday(${table}.finished_at) - julianday(${table}.started_at)) * 1440)) AS INTEGER))`;

// タイトルが同じ未ルーチン化タスクの平均実績。タスク候補の見積の初期値に使う
export const averageActualMinutesByTitle = `${averageActualMinutes("t2")}
   FROM tasks t2
   WHERE t2.title = t.title AND t2.routine_id IS NULL
     AND t2.started_at IS NOT NULL AND t2.finished_at IS NOT NULL
     AND (t2.is_irregular IS NULL OR t2.is_irregular = 0)`;

export const findTaskRow = (db: D1Database, id: string) =>
  db.prepare("SELECT * FROM tasks WHERE id = ?").bind(id).first<TaskRow>();

export const nextOrder = async (
  db: D1Database,
  dailySectionId: string,
): Promise<number> => {
  const row = await db
    .prepare(
      'SELECT MAX("order") as maxOrder FROM tasks WHERE daily_section_id = ?',
    )
    .bind(dailySectionId)
    .first<{ maxOrder: number | null }>();
  return (row?.maxOrder ?? -1) + 1;
};

// ルーチンの見積もりを、イレギュラー除外した完了実績の平均時間に追随させる
export const recalcRoutineEstimate = async (
  db: D1Database,
  routineId: string,
) => {
  await db
    .prepare(
      `UPDATE routines SET estimated_minutes = COALESCE((
         ${averageActualMinutes("tasks")}
         FROM tasks
         WHERE routine_id = ? AND started_at IS NOT NULL AND finished_at IS NOT NULL
           AND (is_irregular IS NULL OR is_irregular = 0)
       ), estimated_minutes) WHERE id = ?`,
    )
    .bind(routineId, routineId)
    .run();
};

// 指定日の「同じ時刻」のdaily_section。移動先の日付の分が未生成なら生成する。
// 同じ時刻が無い（セクションを消したあとなど）場合は、移動元の時刻が属するセクションへ落とす
export const dailySectionOnDate = async (
  db: D1Database,
  date: string,
  fromDailySectionId: string,
): Promise<string | null> => {
  const dailySections = await ensureDailySections(db, date);
  const first = dailySections[0];
  if (first === undefined) return null;

  const from = await db
    .prepare("SELECT time FROM daily_sections WHERE id = ?")
    .bind(fromDailySectionId)
    .first<{ time: string }>();
  if (from === null) return first.id;
  const same = dailySections.find((ds) => ds.time === from.time);
  if (same !== undefined) return same.id;
  const sorted = [...dailySections].sort((a, b) =>
    a.time.localeCompare(b.time),
  );
  return (
    [...sorted].reverse().find((ds) => ds.time <= from.time) ??
    sorted[sorted.length - 1] ??
    first
  ).id;
};
