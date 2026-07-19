import assert from "node:assert/strict";
import { test } from "node:test";
import { DailySectionId } from "../section/daily-section-id.js";
import { SectionId } from "../section/section-id.js";
import { Task } from "../task/task.js";
import { Routine } from "./routine.js";
import { RoutineFrequency } from "./routine-frequency.js";

test("weeklyは重複日を除いてソートする", () => {
  const freq = RoutineFrequency.weekly([3, 1, 3]);
  assert.deepEqual(freq, { type: "weekly", daysOfWeek: [1, 3] });
});

test("weeklyは空配列を拒否する", () => {
  assert.throws(() => RoutineFrequency.weekly([]));
});

test("weeklyは範囲外の曜日を拒否する", () => {
  assert.throws(() => RoutineFrequency.weekly([7]));
});

test("equalsはdaily同士は常にtrue、weeklyは日付集合で比較する", () => {
  assert.equal(
    RoutineFrequency.equals(RoutineFrequency.daily(), RoutineFrequency.daily()),
    true,
  );
  assert.equal(
    RoutineFrequency.equals(
      RoutineFrequency.weekly([1, 2]),
      RoutineFrequency.weekly([2, 1]),
    ),
    true,
  );
  assert.equal(
    RoutineFrequency.equals(
      RoutineFrequency.daily(),
      RoutineFrequency.weekly([1]),
    ),
    false,
  );
});

test("Routine.equalsはidで比較する", () => {
  const a = Routine.create({
    sectionId: SectionId("section-1"),
    name: "洗濯",
    estimatedMinutes: 15,
    scheduledStartTime: "07:00",
    frequency: RoutineFrequency.daily(),
  });
  const b = { ...a, name: "掃除" };
  assert.equal(Routine.equals(a, b), true);
});

test("irregularRateは未記録を除いてイレギュラーの割合を算出する", () => {
  const dailySectionId = DailySectionId("daily-section-1");
  const makeFinished = (isIrregular: boolean | null) => {
    const started = Task.start(
      Task.create({
        title: "洗濯",
        estimatedMinutes: 15,
        dailySectionId,
        order: 0,
      }),
      "2026-07-19T09:00:00.000Z",
    );
    return isIrregular === null
      ? started
      : Task.finish(started, "2026-07-19T09:10:00.000Z", isIrregular);
  };

  assert.equal(
    Routine.irregularRate([
      makeFinished(false),
      makeFinished(true),
      makeFinished(null),
    ]),
    0.5,
  );
  assert.equal(Routine.irregularRate([makeFinished(null)]), null);
  assert.equal(Routine.irregularRate([]), null);
});
