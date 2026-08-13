import { Routine, type RoutineFrequency, Task } from "@task/domain";
import { Hono } from "hono";
import {
  type RoutineRow,
  type TaskRow,
  toRoutine,
  toTask,
} from "../db/rows.js";
import type { Env } from "../index.js";

export const routines = new Hono<{ Bindings: Env }>();

routines.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM routines ORDER BY enabled DESC, scheduled_start_time",
  ).all<RoutineRow>();
  return c.json(results.map(toRoutine));
});

type RoutineBody = {
  sectionId: string;
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
  enabled: boolean;
};

routines.post("/", async (c) => {
  const body = await c.req.json<RoutineBody>();
  const id = crypto.randomUUID();
  const frequency = JSON.stringify(body.frequency);
  const enabled = body.enabled === false ? 0 : 1;
  await c.env.DB.prepare(
    "INSERT INTO routines (id, section_id, name, estimated_minutes, scheduled_start_time, frequency, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      id,
      body.sectionId,
      body.name,
      body.estimatedMinutes,
      body.scheduledStartTime,
      frequency,
      enabled,
    )
    .run();
  return c.json(
    toRoutine({
      id,
      section_id: body.sectionId,
      name: body.name,
      estimated_minutes: body.estimatedMinutes,
      scheduled_start_time: body.scheduledStartTime,
      frequency,
      enabled,
    }),
    201,
  );
});

// 生成済みのルーチンタスクへ名前変更を波及させる範囲。
// 一度開いた日のタスクは生成済みなので、名前を変えてもそのままでは旧名が残る。
// 未来のタスクは「これからやる予定」なので新しい名前に追随させ、
// 過去や着手済みのタスクは実績としてそのときの名前を残す（ADR-0005）。
const renameFutureTasks = async (
  db: D1Database,
  routineId: string,
  name: string,
  today: string,
) => {
  await db
    .prepare(
      `UPDATE tasks SET title = ?
       WHERE routine_id = ? AND started_at IS NULL AND finished_at IS NULL
         AND daily_section_id IN (
           SELECT id FROM daily_sections WHERE date >= ?
         )`,
    )
    .bind(name, routineId, today)
    .run();
};

routines.patch("/:id", async (c) => {
  const id = c.req.param("id");
  // 「今日」は端末のローカルタイムゾーン基準。クライアントが渡さない場合のみUTC日付にフォールバックする
  const today = c.req.query("today") ?? new Date().toISOString().slice(0, 10);
  const body = await c.req.json<Partial<RoutineBody>>();
  const row = await c.env.DB.prepare("SELECT * FROM routines WHERE id = ?")
    .bind(id)
    .first<RoutineRow>();
  if (row === null) return c.json({ error: "not found" }, 404);

  const updated: RoutineRow = {
    id: row.id,
    section_id: body.sectionId ?? row.section_id,
    name: body.name ?? row.name,
    estimated_minutes: body.estimatedMinutes ?? row.estimated_minutes,
    scheduled_start_time: body.scheduledStartTime ?? row.scheduled_start_time,
    frequency: body.frequency ? JSON.stringify(body.frequency) : row.frequency,
    enabled:
      body.enabled === undefined ? row.enabled : body.enabled === false ? 0 : 1,
  };
  await c.env.DB.prepare(
    "UPDATE routines SET section_id = ?, name = ?, estimated_minutes = ?, scheduled_start_time = ?, frequency = ?, enabled = ? WHERE id = ?",
  )
    .bind(
      updated.section_id,
      updated.name,
      updated.estimated_minutes,
      updated.scheduled_start_time,
      updated.frequency,
      updated.enabled,
      updated.id,
    )
    .run();

  if (updated.name !== row.name) {
    await renameFutureTasks(c.env.DB, id, updated.name, today);
  }

  return c.json(toRoutine(updated));
});

// 生成済みタスクは実績として残すため、紐付け（routine_id）だけ外して削除する。
// tasks.routine_id は routines(id) を参照しており、先に外さないと外部キー制約で削除できない。
// skipped_routine_tasks は ON DELETE CASCADE で消える。
routines.delete("/:id", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.batch([
    c.env.DB.prepare(
      "UPDATE tasks SET routine_id = NULL WHERE routine_id = ?",
    ).bind(id),
    c.env.DB.prepare("DELETE FROM routines WHERE id = ?").bind(id),
  ]);
  return c.body(null, 204);
});

routines.get("/:id/stats", async (c) => {
  const id = c.req.param("id");
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM tasks WHERE routine_id = ?",
  )
    .bind(id)
    .all<TaskRow>();
  const tasks = results.map(toTask);

  const actualMinutesList = tasks
    .map((t) => Task.actualMinutes(t))
    .filter((m): m is number => m !== null);
  const averageMinutes =
    actualMinutesList.length === 0
      ? null
      : actualMinutesList.reduce((a, b) => a + b, 0) / actualMinutesList.length;

  return c.json({
    averageMinutes,
    irregularRate: Routine.irregularRate(tasks),
  });
});
