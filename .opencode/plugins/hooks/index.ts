import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Plugin } from "@opencode/plugin";

const execFileAsync = promisify(execFile);

type RunResult = { code: number; output: string };

async function run(
  script: string,
  args: string[],
  cwd: string,
): Promise<RunResult> {
  try {
    const { stdout, stderr } = await execFileAsync("zsh", [script, ...args], {
      cwd,
      maxBuffer: 4 * 1024 * 1024,
    });
    return { code: 0, output: `${stdout}${stderr}`.trim() };
  } catch (error) {
    const e = error as { code?: number; stdout?: string; stderr?: string };
    return {
      code: e.code ?? 1,
      output: `${e.stdout ?? ""}${e.stderr ?? ""}`.trim(),
    };
  }
}

function editedPaths(tool: string, input: unknown): string[] {
  if (tool !== "write" && tool !== "edit" && tool !== "patch") return [];
  const value = input as Record<string, unknown> | undefined;
  if (!value) return [];
  if (tool === "patch") {
    if (typeof value.patchText !== "string") return [];
    return [
      ...value.patchText.matchAll(
        /^\*\*\* (?:Add File|Update File|Move to): (.+)$/gm,
      ),
    ]
      .map((match) => match[1]?.trim() ?? "")
      .filter(Boolean);
  }
  return typeof value.path === "string" ? [value.path] : [];
}

export default Plugin.define({
  id: "hooks.zsh-checks",
  async setup(ctx) {
    const pluginDir = fileURLToPath(new URL(".", import.meta.url));
    const fromLocation = resolve(ctx.location.directory, ".agents/hooks");
    const fromPlugin = resolve(pluginDir, "../../../.agents/hooks");
    const hooksDir = existsSync(resolve(fromLocation, "post-edit-check.sh"))
      ? fromLocation
      : fromPlugin;
    const cwd =
      hooksDir === fromLocation
        ? ctx.location.directory
        : resolve(pluginDir, "../../..");
    const postEdit = resolve(hooksDir, "post-edit-check.sh");
    const stopCheck = resolve(hooksDir, "stop-commit-check.sh");
    const notified = new Set<string>();

    // Claude Code の PostToolUse(Write|Edit) 相当: 検査結果をツール結果に追記する。
    await ctx.tool.hook("execute.after", async (event) => {
      if (event.status !== "completed") return;
      const paths = editedPaths(event.tool, event.input);
      if (paths.length === 0) return;

      const reports: string[] = [];
      for (const path of paths) {
        const result = await run(postEdit, [path], cwd);
        if (result.code !== 0 && result.output) reports.push(result.output);
      }
      if (reports.length === 0) return;

      const current = event.result.content;
      const content =
        typeof current === "string"
          ? [{ type: "text" as const, text: current }]
          : [...(current ?? [])];
      content.push({ type: "text", text: `\n${reports.join("\n\n")}\n` });
      event.result = { ...event.result, content };
    });

    // Claude Code の Stop 相当: アイドル時に未コミット変更を通知する（1セッション1回）。
    const controller = new AbortController();
    void (async () => {
      for await (const event of ctx.event.subscribe({
        types: ["session.idle"],
        signal: controller.signal,
      })) {
        const sessionID = event.data.sessionID;
        const result = await run(stopCheck, [], cwd);
        if (result.code === 0) {
          notified.delete(sessionID);
          continue;
        }
        if (notified.has(sessionID) || !result.output) continue;
        notified.add(sessionID);
        await ctx.session.synthetic({ sessionID, text: result.output });
      }
    })();

    return () => controller.abort();
  },
});
