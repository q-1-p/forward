import { RoutineFrequency } from "@task/domain";
import { ensureDailySections } from "./ensure-daily-sections.js";
import type { RoutineRow, TaskRow } from "./rows.js";
import { toRoutine } from "./rows.js";

// 手動タスク含む既存タスクの末尾に積む。同一セクション内の連続生成でも重複しないよう逐次加算。
const initialOrders = (
  existingTasks: readonly TaskRow[],
): Map<string, number> => {
  const orders = new Map<string, number>();
  for (const t of existingTasks) {
    orders.set(
      t.daily_section_id,
      Math.max(orders.get(t.daily_section_id) ?? 0, t.order + 1),
    );
  }
  return orders;
};

const buildTaskInsert = (
  db: D1Database,
  routine: RoutineRow,
  dailySectionId: string,
  order: number,
) =>
  db
    .prepare(
      'INSERT INTO tasks (id, routine_id, daily_section_id, "order", title, estimated_minutes) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(
      crypto.randomUUID(),
      routine.id,
      dailySectionId,
      order,
      routine.name,
      routine.estimated_minutes,
    );

// 指定日のルーチンタスクのうち未生成のものを生成し、当日の全タスクを返す。
export const generateRoutineTasks = async (
  db: D1Database,
  date: string,
): Promise<TaskRow[]> => {
  const dailySectionRows = await ensureDailySections(db, date);
  const dailySectionIds = dailySectionRows.map((d) => d.id);
  if (dailySectionIds.length === 0) return [];

  const isPastDate = date < new Date().toISOString().slice(0, 10);
  const { results: allRoutines } = await db
    // 生成タスクが開始予定時刻順に並ぶよう、あらかじめソートして取得する
    .prepare(
      "SELECT * FROM routines WHERE enabled = 1 ORDER BY scheduled_start_time",
    )
    .all<RoutineRow>();
  const dueRoutines = isPastDate
    ? []
    : allRoutines.filter((r) =>
        RoutineFrequency.matches(toRoutine(r).frequency, date),
      );

  const placeholders = dailySectionIds.map(() => "?").join(",");
  const { results: existingTasks } = await db
    .prepare(`SELECT * FROM tasks WHERE daily_section_id IN (${placeholders})`)
    .bind(...dailySectionIds)
    .all<TaskRow>();
  const { results: skippedRows } = await db
    .prepare(
      `SELECT routine_id FROM skipped_routine_tasks WHERE daily_section_id IN (${placeholders})`,
    )
    .bind(...dailySectionIds)
    .all<{ routine_id: string }>();

  const generatedRoutineIds = new Set([
    ...existingTasks
      .filter((t) => t.routine_id !== null)
      .map((t) => t.routine_id),
    ...skippedRows.map((s) => s.routine_id),
  ]);

  const nextOrders = initialOrders(existingTasks);

  const inserts = [];
  for (const routine of dueRoutines) {
    if (generatedRoutineIds.has(routine.id)) continue;
    const dailySection = dailySectionRows.find(
      (d) => d.section_id === routine.section_id,
    );
    if (dailySection === undefined) continue;

    const order = nextOrders.get(dailySection.id) ?? 0;
    nextOrders.set(dailySection.id, order + 1);

    inserts.push(buildTaskInsert(db, routine, dailySection.id, order));
  }
  if (inserts.length > 0) await db.batch(inserts);

  const { results } = await db
    .prepare(
      `SELECT * FROM tasks WHERE daily_section_id IN (${placeholders}) ORDER BY daily_section_id, "order"`,
    )
    .bind(...dailySectionIds)
    .all<TaskRow>();
  return results;
};
