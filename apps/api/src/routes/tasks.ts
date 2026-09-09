import type { RoutineFrequency } from "@task/domain";
import { Hono } from "hono";
import { generateRoutineTasks } from "../db/generate-routine-tasks.js";
import { insertRoutine, newRoutineRow } from "../db/routines.js";
import { type TaskRow, toRoutine, toSqlFlag, toTask } from "../db/rows.js";
import {
  averageActualMinutesByTitle,
  dailySectionOnDate,
  findTaskRow,
  nextOrder,
  recalcRoutineEstimate,
} from "../db/tasks.js";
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
              ${averageActualMinutesByTitle}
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
  const row = await findTaskRow(c.env.DB, id);
  if (row === null) return c.json({ error: "not found" }, 404);

  const updated: TaskRow = {
    ...row,
    title: body.title ?? row.title,
    estimated_minutes: body.estimatedMinutes ?? row.estimated_minutes,
    daily_section_id: body.dailySectionId ?? row.daily_section_id,
    order: body.order ?? row.order,
    is_irregular:
      body.isIrregular === undefined
        ? row.is_irregular
        : toSqlFlag(body.isIrregular),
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

// タスクを別の日付へ移す。日付はdaily_section経由で持つため、移動先の同じセクションへ入れ直す。
// 実績時刻の日付合わせは端末のローカルタイムゾーンが要るので、先にPATCHでクライアントから受け取る
tasks.put("/:id/date", async (c) => {
  const id = c.req.param("id");
  const body = await c.req
    .json<{ date?: string }>()
    .catch((): { date?: string } => ({}));
  const date = body.date;
  // 不正な日付でdaily_sectionsを作らないよう、形式を確かめてから進む
  if (date === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: "date is required" }, 400);
  }

  const row = await findTaskRow(c.env.DB, id);
  if (row === null) return c.json({ error: "not found" }, 404);

  const dailySectionId = await dailySectionOnDate(
    c.env.DB,
    date,
    row.daily_section_id,
  );
  if (dailySectionId === null) return c.json({ error: "no section" }, 404);
  if (dailySectionId === row.daily_section_id) return c.json(toTask(row));

  // 移動先での並びは末尾。移動元の並びは詰めないが、画面側の並べ替えでいずれ振り直される
  const order = await nextOrder(c.env.DB, dailySectionId);
  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE tasks SET daily_section_id = ?, "order" = ? WHERE id = ?',
    ).bind(dailySectionId, order, id),
    // 移動元の日にルーチンタスクが生え直さないよう、削除と同じく生成済みとして記録する
    ...(row.routine_id === null
      ? []
      : [
          c.env.DB.prepare(
            "INSERT OR IGNORE INTO skipped_routine_tasks (daily_section_id, routine_id) VALUES (?, ?)",
          ).bind(row.daily_section_id, row.routine_id),
        ]),
  ]);

  return c.json(toTask({ ...row, daily_section_id: dailySectionId, order }));
});

tasks.post("/:id/start", async (c) => {
  const id = c.req.param("id");
  const startedAt = new Date().toISOString();
  await c.env.DB.prepare("UPDATE tasks SET started_at = ? WHERE id = ?")
    .bind(startedAt, id)
    .run();
  const row = await findTaskRow(c.env.DB, id);
  if (row === null) return c.json({ error: "not found" }, 404);
  return c.json(toTask(row));
});

tasks.post("/:id/finish", async (c) => {
  const id = c.req.param("id");
  type FinishBody = { finishedAt?: string; isIrregular?: boolean | null };
  const body = await c.req.json<FinishBody>().catch((): FinishBody => ({}));
  const row = await findTaskRow(c.env.DB, id);
  if (row === null) return c.json({ error: "not found" }, 404);
  if (row.started_at === null) {
    return c.json({ error: "task not started" }, 400);
  }

  const finishedAt = body.finishedAt ?? new Date().toISOString();
  if (finishedAt <= row.started_at) {
    return c.json({ error: "invalid time range" }, 400);
  }
  const isIrregular = toSqlFlag(body.isIrregular ?? null);
  await c.env.DB.prepare(
    "UPDATE tasks SET finished_at = ?, is_irregular = ? WHERE id = ?",
  )
    .bind(finishedAt, isIrregular, id)
    .run();

  if (row.routine_id !== null) {
    await recalcRoutineEstimate(c.env.DB, row.routine_id);
  }

  return c.json(
    toTask({ ...row, finished_at: finishedAt, is_irregular: isIrregular }),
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

  const row = await findTaskRow(c.env.DB, id);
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

  const routineRow = newRoutineRow({
    ...body,
    sectionId: dailySection.section_id,
  });

  await c.env.DB.batch([
    insertRoutine(c.env.DB, routineRow),
    c.env.DB.prepare("UPDATE tasks SET routine_id = ? WHERE id = ?").bind(
      routineRow.id,
      id,
    ),
  ]);

  return c.json(
    {
      routine: toRoutine(routineRow),
      task: toTask({ ...row, routine_id: routineRow.id }),
    },
    201,
  );
});
