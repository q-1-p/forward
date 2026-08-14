import assert from "node:assert/strict";
import { test } from "node:test";
import { DailySectionId } from "../section/daily-section-id.js";
import { Task } from "./task.js";

const dailySectionId = DailySectionId("daily-section-1");

test("actualMinutesは終了するまでnull、終了後は開始・終了時刻から算出される", () => {
  let task = Task.create({
    title: "foo",
    estimatedMinutes: 30,
    dailySectionId,
    order: 0,
  });
  assert.equal(Task.actualMinutes(task), null);

  task = Task.start(task, "2026-07-19T09:00:00.000Z");
  assert.equal(Task.actualMinutes(task), null);

  task = Task.finish(task, "2026-07-19T09:25:00.000Z");
  assert.equal(Task.actualMinutes(task), 25);
});

test("finishは終了時刻が開始時刻以前だと拒否する", () => {
  const started = Task.start(
    Task.create({
      title: "foo",
      estimatedMinutes: 10,
      dailySectionId,
      order: 0,
    }),
    "2026-07-19T09:00:00.000Z",
  );
  assert.throws(() => Task.finish(started, "2026-07-19T09:00:00.000Z"));
});

test("isIrregularはfinishするまでnull、finish時に渡した値が入る", () => {
  const started = Task.start(
    Task.create({
      title: "foo",
      estimatedMinutes: 10,
      dailySectionId,
      order: 0,
    }),
    "2026-07-19T09:00:00.000Z",
  );
  assert.equal(started.isIrregular, null);

  const finished = Task.finish(started, "2026-07-19T09:10:00.000Z", true);
  assert.equal(finished.isIrregular, true);
});

test("remainingMinutesは見積から実績を引いた残り、超過時は0になる", () => {
  const started = Task.start(
    Task.create({
      title: "foo",
      estimatedMinutes: 30,
      dailySectionId,
      order: 0,
    }),
    "2026-07-19T09:00:00.000Z",
  );
  // 未完了なら見積のまま
  assert.equal(Task.remainingMinutes(started), 30);

  assert.equal(
    Task.remainingMinutes(Task.finish(started, "2026-07-19T09:10:30.000Z")),
    20,
  );
  assert.equal(
    Task.remainingMinutes(Task.finish(started, "2026-07-19T09:40:00.000Z")),
    0,
  );
});

test("equalsはフィールドの内容ではなくidで比較する", () => {
  const a = Task.create({
    title: "foo",
    estimatedMinutes: 10,
    dailySectionId,
    order: 0,
  });
  const b = { ...a, title: "bar" };
  assert.equal(Task.equals(a, b), true);
});
