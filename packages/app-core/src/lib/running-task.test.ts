import assert from "node:assert/strict";
import { test } from "node:test";
import { DailySection, type Task } from "@task/domain";
import { elapsedSecondsOf, nextTaskOf, runningTaskOf } from "./running-task.js";

const morning = DailySection.create({
  sectionId: "s-morning" as DailySection["sectionId"],
  date: "2026-08-15",
  time: "06:00",
});
const night = DailySection.create({
  sectionId: "s-night" as DailySection["sectionId"],
  date: "2026-08-15",
  time: "18:00",
});

const task = (input: Partial<Task> & Pick<Task, "id">): Task => ({
  routineId: null,
  dailySectionId: morning.id,
  order: 0,
  title: "task",
  estimatedMinutes: 15,
  startedAt: null,
  finishedAt: null,
  isIrregular: null,
  ...input,
});

test("runningTaskOfは開始済み・未完了のうち最後に開始したものを返す", () => {
  const tasks = [
    task({ id: "a" as Task["id"], startedAt: "2026-08-15T09:00:00.000Z" }),
    task({
      id: "b" as Task["id"],
      startedAt: "2026-08-15T10:00:00.000Z",
      finishedAt: "2026-08-15T10:30:00.000Z",
    }),
    task({ id: "c" as Task["id"], startedAt: "2026-08-15T11:00:00.000Z" }),
  ];
  assert.equal(runningTaskOf(tasks)?.id, "c");
  assert.equal(runningTaskOf([]), null);
});

test("nextTaskOfは実行中タスクのセクション以降で最初の未着手タスクを返す", () => {
  const current = task({
    id: "current" as Task["id"],
    dailySectionId: night.id,
    order: 0,
    startedAt: "2026-08-15T09:00:00.000Z",
  });
  const tasks = [
    // 前の時間帯に残った未着手タスクは対象外
    task({ id: "left" as Task["id"], dailySectionId: morning.id, order: 0 }),
    current,
    task({ id: "next" as Task["id"], dailySectionId: night.id, order: 1 }),
    task({ id: "later" as Task["id"], dailySectionId: night.id, order: 2 }),
  ];
  assert.equal(nextTaskOf(tasks, [morning, night], current)?.id, "next");
});

test("nextTaskOfは次の未着手タスクがなければnullを返す", () => {
  const current = task({
    id: "current" as Task["id"],
    dailySectionId: night.id,
    startedAt: "2026-08-15T09:00:00.000Z",
  });
  assert.equal(nextTaskOf([current], [morning, night], current), null);
});

test("elapsedSecondsOfは開始からの経過秒、未開始は0を返す", () => {
  const started = task({
    id: "a" as Task["id"],
    startedAt: "2026-08-15T09:00:00.000Z",
  });
  assert.equal(
    elapsedSecondsOf(started, new Date("2026-08-15T09:01:30.000Z")),
    90,
  );
  assert.equal(
    elapsedSecondsOf(task({ id: "b" as Task["id"] }), new Date()),
    0,
  );
});
