import assert from "node:assert/strict";
import { test } from "node:test";
import type { Task } from "@task/domain";
import { TaskId } from "@task/domain";
import { orderTasksInSection } from "./task-order.js";

const task = (
  id: string,
  order: number,
  startedAt: string | null = null,
): Task => ({
  id: TaskId(id),
  routineId: null,
  dailySectionId: "ds" as Task["dailySectionId"],
  order,
  title: id,
  estimatedMinutes: 10,
  startedAt,
  finishedAt: null,
  isIrregular: null,
});

test("開始済みは開始時刻の昇順、未開始は後ろに回る", () => {
  const ordered = orderTasksInSection([
    task("a", 0),
    task("b", 1, "2026-08-02T10:00:00.000Z"),
    task("c", 2, "2026-08-02T09:00:00.000Z"),
  ]);
  assert.deepEqual(
    ordered.map((t) => t.id),
    ["c", "b", "a"],
  );
});

test("未開始同士は元のorderを保つ", () => {
  const ordered = orderTasksInSection([
    task("b", 1),
    task("a", 0),
    task("c", 2, "2026-08-02T09:00:00.000Z"),
  ]);
  assert.deepEqual(
    ordered.map((t) => t.id),
    ["c", "a", "b"],
  );
});

test("orderは0から振り直される", () => {
  const ordered = orderTasksInSection([task("a", 5), task("b", 9)]);
  assert.deepEqual(
    ordered.map((t) => t.order),
    [0, 1],
  );
});
