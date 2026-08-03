import type { RoutineFrequency } from "@task/domain";
import { Hono } from "hono";
import { generateRoutineTasks } from "../db/generate-routine-tasks.js";
import { type TaskRow, toRoutine, toTask } from "../db/rows.js";
import type { Env } from "../index.js";

export const tasks = new Hono<{ Bindings: Env }>();

tasks.get("/", async (c) => {
  const date = c.req.query("date");
  if (date === undefined) return c.json({ error: "date is required" }, 400);

  const rows = await generateRoutineTasks(c.env.DB, date);
  return c.json(rows.map(toTask));
});

// 入力中のタイトルに部分一致する候補。ルーチン（有効・無効とも）と、まだルーチン化していない過去タスクの2系統。
// 有効ルーチンも候補に出すのは、予定日以外にやる・同じ日に追加でやる場合に、
// 実績を既存ルーチンへ集約したまま単発のタスクを作れるようにするため。
// 過去タスク側の見積はイレギュラー除外の平均実績（実績なしは直近の見積）を返し、
// 無効ルーチンを作るときの初期値にする
tasks.get("/suggestions", async (c) => {
  const q = c.req.query("q");
  if (q === undefined || q.trim() === "") return c.json([]);
  const like = `%${q}%`;

  const { results: routineRows } = await c.env.DB.prepare(
    `SELECT id, name, estimated_minutes, section_id
     FROM routines
     WHERE name LIKE ? COLLATE NOCASE
     ORDER BY enabled DESC, name
     LIMIT 8`,
  )
    .bind(like)
    .all<{
      id: string;
      name: string;
      estimated_minutes: number;
      section_id: string;
    }>();

  const { results: taskRows } = await c.env.DB.prepare(
    `SELECT t.title,
            COALESCE((
              SELECT MAX(1, CAST(ROUND(AVG((julianday(t2.finished_at) - julianday(t2.started_at)) * 1440)) AS INTEGER))
              FROM tasks t2
              WHERE t2.title = t.title AND t2.routine_id IS NULL
                AND t2.started_at IS NOT NULL AND t2.finished_at IS NOT NULL
                AND (t2.is_irregular IS NULL OR t2.is_irregular = 0)
            ), t.estimated_minutes) AS estimated_minutes,
            ds.section_id, MAX(t.rowid) as latest
     FROM tasks t
     JOIN daily_sections ds ON ds.id = t.daily_section_id
     WHERE t.routine_id IS NULL AND t.title LIKE ? COLLATE NOCASE
       AND NOT EXISTS (SELECT 1 FROM routines r WHERE r.name = t.title)
     GROUP BY t.title
     ORDER BY latest DESC
     LIMIT 8`,
  )
    .bind(like)
    .all<{ title: string; estimated_minutes: number; section_id: string }>();

  return c.json(
    [
      ...routineRows.map((row) => ({
        title: row.name,
        estimatedMinutes: row.estimated_minutes,
        sectionId: row.section_id,
        routineId: row.id,
      })),
      ...taskRows.map((row) => ({
        title: row.title,
        estimatedMinutes: row.estimated_minutes,
        sectionId: row.section_id,
        routineId: null,
      })),
    ].slice(0, 8),
  );
});

type CreateTaskBody = {
  title: string;
  estimatedMinutes: number;
  dailySectionId: string;
  order?: number;
  routineId?: string | null;
};

tasks.post("/", async (c) => {
  const body = await c.req.json<CreateTaskBody>();
  const id = crypto.randomUUID();

  const order = body.order ?? (await nextOrder(c.env.DB, body.dailySectionId));
  const routineId = body.routineId ?? null;

  await c.env.DB.prepare(
    'INSERT INTO tasks (id, routine_id, daily_section_id, "order", title, estimated_minutes) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(
      id,
      routineId,
      body.dailySectionId,
      order,
      body.title,
      body.estimatedMinutes,
    )
    .run();

  return c.json(
    toTask({
      id,
      routine_id: routineId,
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
  enabled?: boolean;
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
  const frequency = JSON.stringify(body.frequency);
  const enabled = body.enabled === false ? 0 : 1;

  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO routines (id, section_id, name, estimated_minutes, scheduled_start_time, frequency, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).bind(
      routineId,
      dailySection.section_id,
      body.name,
      body.estimatedMinutes,
      body.scheduledStartTime,
      frequency,
      enabled,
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
        frequency,
        enabled,
      }),
      task: toTask({ ...row, routine_id: routineId }),
    },
    201,
  );
});
