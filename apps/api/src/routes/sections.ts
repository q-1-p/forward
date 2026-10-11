import { Hono } from "hono";
import { type SectionRow, toSection } from "../db/rows.js";
import type { Env } from "../index.js";

export const sections = new Hono<{ Bindings: Env }>();

sections.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT * FROM sections ORDER BY time",
  ).all<SectionRow>();
  return c.json(results.map(toSection));
});

sections.post("/", async (c) => {
  const body = await c.req.json<{ name: string; time: string }>();
  const existing = await c.env.DB.prepare(
    "SELECT * FROM sections WHERE time = ?",
  )
    .bind(body.time)
    .first<SectionRow>();
  if (existing !== null) return c.json({ error: "already exists" }, 409);
  await c.env.DB.prepare("INSERT INTO sections (time, name) VALUES (?, ?)")
    .bind(body.time, body.name)
    .run();
  return c.json(toSection({ time: body.time, name: body.name }), 201);
});

sections.patch("/:time", async (c) => {
  const time = decodeURIComponent(c.req.param("time"));
  const body = await c.req.json<{ name?: string; time?: string }>();
  const row = await c.env.DB.prepare("SELECT * FROM sections WHERE time = ?")
    .bind(time)
    .first<SectionRow>();
  if (row === null) return c.json({ error: "not found" }, 404);

  const updated: SectionRow = {
    time: body.time ?? row.time,
    name: body.name ?? row.name,
  };
  if (updated.time !== row.time) {
    const conflict = await c.env.DB.prepare(
      "SELECT * FROM sections WHERE time = ?",
    )
      .bind(updated.time)
      .first<SectionRow>();
    if (conflict !== null) return c.json({ error: "already exists" }, 409);
  }
  await c.env.DB.prepare(
    "UPDATE sections SET time = ?, name = ? WHERE time = ?",
  )
    .bind(updated.time, updated.name, row.time)
    .run();
  return c.json(toSection(updated));
});

sections.delete("/:time", async (c) => {
  const time = decodeURIComponent(c.req.param("time"));
  await c.env.DB.prepare("DELETE FROM sections WHERE time = ?")
    .bind(time)
    .run();
  return c.body(null, 204);
});
