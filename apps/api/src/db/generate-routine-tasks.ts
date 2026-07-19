import type { RoutineFrequency } from "@task/domain";
import { ensureDailySections } from "./ensure-daily-sections.js";
import type { RoutineRow, TaskRow } from "./rows.js";
import { toFrequency } from "./rows.js";

const matchesFrequency = (
  frequency: RoutineFrequency,
  dayOfWeek: number,
): boolean =>
  frequency.type === "daily" || frequency.daysOfWeek.includes(dayOfWeek);

// 指定日のルーチンタスクのうち未生成のものを生成し、当日の全タスクを返す。
export const generateRoutineTasks = async (
  db: D1Database,
  date: string,
): Promise<TaskRow[]> => {
  const dailySectionRows = await ensureDailySections(db, date);
  const dailySectionIds = dailySectionRows.map((d) => d.id);
  if (dailySectionIds.length === 0) return [];

  const dayOfWeek = new Date(`${date}T00:00:00Z`).getUTCDay();
  const { results: allRoutines } = await db
    .prepare("SELECT * FROM routines")
    .all<RoutineRow>();
  const dueRoutines = allRoutines.filter((r) =>
    matchesFrequency(
      toFrequency(r.frequency_type, r.frequency_days_of_week),
      dayOfWeek,
    ),
  );

  const placeholders = dailySectionIds.map(() => "?").join(",");
  const { results: existingTasks } = await db
    .prepare(
      `SELECT * FROM tasks WHERE daily_section_id IN (${placeholders}) AND routine_id IS NOT NULL`,
    )
    .bind(...dailySectionIds)
    .all<TaskRow>();
  const generatedRoutineIds = new Set(existingTasks.map((t) => t.routine_id));

  const inserts = [];
  for (const routine of dueRoutines) {
    if (generatedRoutineIds.has(routine.id)) continue;
    const dailySection = dailySectionRows.find(
      (d) => d.section_id === routine.section_id,
    );
    if (dailySection === undefined) continue;

    const maxOrder = existingTasks
      .filter((t) => t.daily_section_id === dailySection.id)
      .reduce((max, t) => Math.max(max, t.order), -1);

    inserts.push(
      db
        .prepare(
          'INSERT INTO tasks (id, routine_id, daily_section_id, "order", title, estimated_minutes) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(
          crypto.randomUUID(),
          routine.id,
          dailySection.id,
          maxOrder + 1,
          routine.name,
          routine.estimated_minutes,
        ),
    );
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
