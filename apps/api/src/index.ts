import { Hono } from "hono";
import { cors } from "hono/cors";
import { dailySections } from "./routes/daily-sections.js";
import { routines } from "./routes/routines.js";
import { sections } from "./routes/sections.js";
import { tasks } from "./routes/tasks.js";

export type Env = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Env }>();

app.use("*", cors());

app.get("/", (c) => c.text("OK"));
app.route("/sections", sections);
app.route("/daily-sections", dailySections);
app.route("/routines", routines);
app.route("/tasks", tasks);

export default app;
