import { Hono } from "hono";
import { ensureDailySections } from "../db/ensure-daily-sections.js";
import { toDailySection } from "../db/rows.js";
import type { Env } from "../index.js";

export const dailySections = new Hono<{ Bindings: Env }>();

dailySections.get("/", async (c) => {
  const date = c.req.query("date");
  if (date === undefined) return c.json({ error: "date is required" }, 400);

  const rows = await ensureDailySections(c.env.DB, date);
  return c.json(rows.map(toDailySection));
});

// 指定daily_section内のタスクをtaskIds順にorder=0..nで再採番する。
dailySections.put("/:id/tasks/reorder", async (c) => {
  const dailySectionId = c.req.param("id");
  const { taskIds } = await c.req.json<{ taskIds: string[] }>();

  const updates = taskIds.map((taskId, order) =>
    c.env.DB.prepare(
      'UPDATE tasks SET daily_section_id = ?, "order" = ? WHERE id = ?',
    ).bind(dailySectionId, order, taskId),
  );
  if (updates.length > 0) await c.env.DB.batch(updates);
  return c.body(null, 204);
});
