import { Hono } from "hono";
import { type SectionRow, toSection } from "../db/rows.js";
import type { Env } from "../index.js";

export const sections = new Hono<{ Bindings: Env }>();

sections.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM sections ORDER BY start",
  ).all<SectionRow>();
  return c.json(results.map(toSection));
});

sections.post("/", async (c) => {
  const body = await c.req.json<{ name: string; start: string; end: string }>();
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT INTO sections (id, name, start, end) VALUES (?, ?, ?, ?)",
  )
    .bind(id, body.name, body.start, body.end)
    .run();
  return c.json(
    toSection({ id, name: body.name, start: body.start, end: body.end }),
    201,
  );
});

sections.patch("/:id", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{
    name?: string;
    start?: string;
    end?: string;
  }>();
  const row = await c.env.DB.prepare("SELECT * FROM sections WHERE id = ?")
    .bind(id)
    .first<SectionRow>();
  if (row === null) return c.json({ error: "not found" }, 404);

  const updated: SectionRow = {
    id: row.id,
    name: body.name ?? row.name,
    start: body.start ?? row.start,
    end: body.end ?? row.end,
  };
  await c.env.DB.prepare(
    "UPDATE sections SET name = ?, start = ?, end = ? WHERE id = ?",
  )
    .bind(updated.name, updated.start, updated.end, updated.id)
    .run();
  return c.json(toSection(updated));
});

sections.delete("/:id", async (c) => {
  const id = c.req.param("id");
  await c.env.DB.prepare("DELETE FROM sections WHERE id = ?").bind(id).run();
  return c.body(null, 204);
});
