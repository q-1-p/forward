import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import type { Env } from "./index.js";

const sha256Hex = async (text: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

// ponytail: トークン = AUTH_PASSWORD のSHA-256固定値（無期限・単一ユーザー）。
// 期限やユーザー管理が必要になったら署名付きトークンへ。
export const requireAuth = createMiddleware<{ Bindings: Env }>(
  async (c, next) => {
    const token = c.req.header("Authorization")?.replace(/^Bearer /, "");
    if (token !== (await sha256Hex(c.env.AUTH_PASSWORD))) {
      return c.json({ error: "unauthorized" }, 401);
    }
    await next();
  },
);

export const auth = new Hono<{ Bindings: Env }>();

auth.post("/login", async (c) => {
  const body = await c.req.json<{ password: string }>();
  if (body.password !== c.env.AUTH_PASSWORD) {
    return c.json({ error: "invalid password" }, 401);
  }
  return c.json({ token: await sha256Hex(body.password) });
});
