import assert from "node:assert/strict";
import { test } from "node:test";
import type { Task } from "@task/domain";
import { TaskId } from "@task/domain";
import { previousFinishedAtOf } from "./task-time.js";

const task = (
  id: string,
  startedAt: string | null = null,
  finishedAt: string | null = null,
  dailySectionId = "ds",
): Task => ({
  id: TaskId(id),
  routineId: null,
  dailySectionId: dailySectionId as Task["dailySectionId"],
  order: 0,
  title: id,
  estimatedMinutes: 10,
  startedAt,
  finishedAt,
  isIrregular: null,
});

const target = task("target");

test("完了済みのうち最後に終わったタスクの終了時刻を返す", () => {
  const tasks = [
    task("a", "2026-08-02T08:00:00.000Z", "2026-08-02T09:00:00.000Z"),
    task("b", "2026-08-02T09:00:00.000Z", "2026-08-02T09:30:00.000Z"),
    target,
  ];
  assert.equal(previousFinishedAtOf(tasks, target), "2026-08-02T09:30:00.000Z");
});

test("セクションを跨いで探す", () => {
  const tasks = [
    task("a", "2026-08-02T09:00:00.000Z", "2026-08-02T09:30:00.000Z", "other"),
    target,
  ];
  assert.equal(previousFinishedAtOf(tasks, target), "2026-08-02T09:30:00.000Z");
});

test("自分の終了時刻より後に終わったタスクは見ない", () => {
  const finished = task(
    "target",
    "2026-08-02T09:00:00.000Z",
    "2026-08-02T09:30:00.000Z",
  );
  const tasks = [
    task("a", "2026-08-02T08:00:00.000Z", "2026-08-02T08:30:00.000Z"),
    task("b", "2026-08-02T10:00:00.000Z", "2026-08-02T10:30:00.000Z"),
    finished,
  ];
  assert.equal(
    previousFinishedAtOf(tasks, finished),
    "2026-08-02T08:30:00.000Z",
  );
});

test("未完了のタスクしかなければnull", () => {
  const tasks = [task("a", "2026-08-02T09:00:00.000Z"), task("b"), target];
  assert.equal(previousFinishedAtOf(tasks, target), null);
});
