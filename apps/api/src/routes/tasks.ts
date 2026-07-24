import type { RoutineFrequency } from "@task/domain";
import { Hono } from "hono";
import { generateRoutineTasks } from "../db/generate-routine-tasks.js";
import {
  frequencyToColumns,
  type TaskRow,
  toRoutine,
  toTask,
} from "../db/rows.js";
import type { Env } from "../index.js";

export const tasks = new Hono<{ Bindings: Env }>();

tasks.get("/", async (c) => {
  const date = c.req.query("date");
  if (date === undefined) return c.json({ error: "date is required" }, 400);

  const rows = await generateRoutineTasks(c.env.DB, date);
  return c.json(rows.map(toTask));
});

// 入力中のタイトルに部分一致する過去タスク（ルーチン以外）を新しい順で候補提示
tasks.get("/suggestions", async (c) => {
  const q = c.req.query("q");
  if (q === undefined || q.trim() === "") return c.json([]);

  const { results } = await c.env.DB.prepare(
    `SELECT t.title, t.estimated_minutes, ds.section_id, MAX(t.rowid) as latest
     FROM tasks t
     JOIN daily_sections ds ON ds.id = t.daily_section_id
     WHERE t.routine_id IS NULL AND t.title LIKE ? COLLATE NOCASE
     GROUP BY t.title
     ORDER BY latest DESC
     LIMIT 8`,
  )
    .bind(`%${q}%`)
    .all<{ title: string; estimated_minutes: number; section_id: string }>();

  return c.json(
    results.map((row) => ({
      title: row.title,
      estimatedMinutes: row.estimated_minutes,
      sectionId: row.section_id,
    })),
  );
});

type CreateTaskBody = {
  title: string;
  estimatedMinutes: number;
  dailySectionId: string;
  order?: number;
};

tasks.post("/", async (c) => {
  const body = await c.req.json<CreateTaskBody>();
  const id = crypto.randomUUID();

  const order = body.order ?? (await nextOrder(c.env.DB, body.dailySectionId));

  await c.env.DB.prepare(
    'INSERT INTO tasks (id, routine_id, daily_section_id, "order", title, estimated_minutes) VALUES (?, NULL, ?, ?, ?, ?)',
  )
    .bind(id, body.dailySectionId, order, body.title, body.estimatedMinutes)
    .run();

  return c.json(
    toTask({
      id,
      routine_id: null,
      daily_section_id: body.dailySectionId,
      order,
      title: body.title,
      estimated_minutes: body.estimatedMinutes,
      started_at: null,
      finished_at: null,
      is_irregular: null,
    }),
    201,
  );
});

// ルーチンの見積もりを、イレギュラー除外した完了実績の平均時間に追随させる
const recalcRoutineEstimate = async (db: D1Database, routineId: string) => {
  await db
    .prepare(
      `UPDATE routines SET estimated_minutes = COALESCE((
         SELECT MAX(1, CAST(ROUND(AVG((julianday(finished_at) - julianday(started_at)) * 1440)) AS INTEGER))
         FROM tasks
         WHERE routine_id = ? AND started_at IS NOT NULL AND finished_at IS NOT NULL
           AND (is_irregular IS NULL OR is_irregular = 0)
       ), estimated_minutes) WHERE id = ?`,
    )
    .bind(routineId, routineId)
    .run();
};

const nextOrder = async (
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

type UpdateTaskBody = Partial<{
  title: string;
  estimatedMinutes: number;
  dailySectionId: string;
  order: number;
  isIrregular: boolean | null;
  startedAt: string | null;
  finishedAt: string | null;
}>;

tasks.patch("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<UpdateTaskBody>();
  const row = await c.env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
    .bind(id)
    .first<TaskRow>();
  if (row === null) return c.json({ error: "not found" }, 404);

  const updated: TaskRow = {
    ...row,
    title: body.title ?? row.title,
    estimated_minutes: body.estimatedMinutes ?? row.estimated_minutes,
    daily_section_id: body.dailySectionId ?? row.daily_section_id,
    order: body.order ?? row.order,
    is_irregular:
      body.isIrregular !== undefined
        ? body.isIrregular === null
          ? null
          : body.isIrregular
            ? 1
            : 0
        : row.is_irregular,
    started_at: body.startedAt !== undefined ? body.startedAt : row.started_at,
    finished_at:
      body.finishedAt !== undefined ? body.finishedAt : row.finished_at,
  };

  if (updated.finished_at !== null && updated.started_at === null) {
    return c.json({ error: "invalid time range" }, 400);
  }
  if (
    updated.started_at !== null &&
    updated.finished_at !== null &&
    updated.finished_at <= updated.started_at
  ) {
    return c.json({ error: "invalid time range" }, 400);
  }

  await c.env.DB.prepare(
    'UPDATE tasks SET title = ?, estimated_minutes = ?, daily_section_id = ?, "order" = ?, is_irregular = ?, started_at = ?, finished_at = ? WHERE id = ?',
  )
    .bind(
      updated.title,
      updated.estimated_minutes,
      updated.daily_section_id,
      updated.order,
      updated.is_irregular,
      updated.started_at,
      updated.finished_at,
      updated.id,
    )
    .run();

  if (
    (body.isIrregular !== undefined ||
      body.startedAt !== undefined ||
      body.finishedAt !== undefined) &&
    row.routine_id !== null
  ) {
    await recalcRoutineEstimate(c.env.DB, row.routine_id);
  }

  return c.json(toTask(updated));
});

tasks.post("/:id/start", async (c) => {
  const id = c.req.param("id");
  const startedAt = new Date().toISOString();
  await c.env.DB.prepare("UPDATE tasks SET started_at = ? WHERE id = ?")
    .bind(startedAt, id)
    .run();
  const row = await c.env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
    .bind(id)
    .first<TaskRow>();
  if (row === null) return c.json({ error: "not found" }, 404);
  return c.json(toTask(row));
});

tasks.post("/:id/finish", async (c) => {
  const id = c.req.param("id");
  type FinishBody = { finishedAt?: string; isIrregular?: boolean | null };
  const body = await c.req.json<FinishBody>().catch((): FinishBody => ({}));
  const row = await c.env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
    .bind(id)
    .first<TaskRow>();
  if (row === null) return c.json({ error: "not found" }, 404);
  if (row.started_at === null) {
    return c.json({ error: "task not started" }, 400);
  }

  const finishedAt = body.finishedAt ?? new Date().toISOString();
  if (finishedAt <= row.started_at) {
    return c.json({ error: "invalid time range" }, 400);
  }
  const isIrregular = body.isIrregular ?? null;
  await c.env.DB.prepare(
    "UPDATE tasks SET finished_at = ?, is_irregular = ? WHERE id = ?",
  )
    .bind(finishedAt, isIrregular === null ? null : isIrregular ? 1 : 0, id)
    .run();

  if (row.routine_id !== null) {
    await recalcRoutineEstimate(c.env.DB, row.routine_id);
  }

  return c.json(
    toTask({
      ...row,
      finished_at: finishedAt,
      is_irregular: isIrregular === null ? null : isIrregular ? 1 : 0,
    }),
  );
});

tasks.delete("/:id", async (c) => {
  const id = c.req.param("id");
  const row = await c.env.DB.prepare(
    "SELECT routine_id, daily_section_id FROM tasks WHERE id = ?",
  )
    .bind(id)
    .first<{ routine_id: string | null; daily_section_id: string }>();

  await c.env.DB.prepare("DELETE FROM tasks WHERE id = ?").bind(id).run();

  if (row !== null && row.routine_id !== null) {
    await c.env.DB.prepare(
      "INSERT OR IGNORE INTO skipped_routine_tasks (daily_section_id, routine_id) VALUES (?, ?)",
    )
      .bind(row.daily_section_id, row.routine_id)
      .run();
  }

  return c.body(null, 204);
});

type ConvertToRoutineBody = {
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
};

tasks.post("/:id/convert-to-routine", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<ConvertToRoutineBody>();

  const row = await c.env.DB.prepare("SELECT * FROM tasks WHERE id = ?")
    .bind(id)
    .first<TaskRow>();
  if (row === null) return c.json({ error: "not found" }, 404);
  if (row.routine_id !== null) {
    return c.json({ error: "already a routine task" }, 400);
  }

  const dailySection = await c.env.DB.prepare(
    "SELECT section_id FROM daily_sections WHERE id = ?",
  )
    .bind(row.daily_section_id)
    .first<{ section_id: string }>();
  if (dailySection === null) {
    return c.json({ error: "daily section not found" }, 404);
  }

  const routineId = crypto.randomUUID();
  const { type, daysOfWeek } = frequencyToColumns(body.frequency);

  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO routines (id, section_id, name, estimated_minutes, scheduled_start_time, frequency_type, frequency_days_of_week) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).bind(
      routineId,
      dailySection.section_id,
      body.name,
      body.estimatedMinutes,
      body.scheduledStartTime,
      type,
      daysOfWeek,
    ),
    c.env.DB.prepare("UPDATE tasks SET routine_id = ? WHERE id = ?").bind(
      routineId,
      id,
    ),
  ]);

  return c.json(
    {
      routine: toRoutine({
        id: routineId,
        section_id: dailySection.section_id,
        name: body.name,
        estimated_minutes: body.estimatedMinutes,
        scheduled_start_time: body.scheduledStartTime,
        frequency_type: type,
        frequency_days_of_week: daysOfWeek,
      }),
      task: toTask({ ...row, routine_id: routineId }),
    },
    201,
  );
});
