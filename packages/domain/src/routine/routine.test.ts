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

test("intervalは不正な間隔・開始日を拒否する", () => {
  assert.throws(() => RoutineFrequency.interval(0, "2026-07-26"));
  assert.throws(() => RoutineFrequency.interval(3, "2026/07/26"));
});

test("monthlyByWeekはweek=0や範囲外の曜日を拒否する", () => {
  assert.throws(() => RoutineFrequency.monthlyByWeek(0, 1));
  assert.throws(() => RoutineFrequency.monthlyByWeek(2, 7));
});

test("matches: dailyは常に該当、weeklyは曜日一致で判定する", () => {
  // 2026-07-27は月曜
  assert.equal(
    RoutineFrequency.matches(RoutineFrequency.daily(), "2026-07-27"),
    true,
  );
  assert.equal(
    RoutineFrequency.matches(RoutineFrequency.weekly([1]), "2026-07-27"),
    true,
  );
  assert.equal(
    RoutineFrequency.matches(RoutineFrequency.weekly([1]), "2026-07-28"),
    false,
  );
});

test("matches: intervalは開始日起点で間隔日ごとに該当し、開始日より前は該当しない", () => {
  const freq = RoutineFrequency.interval(3, "2026-07-26");
  assert.equal(RoutineFrequency.matches(freq, "2026-07-26"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-07-27"), false);
  assert.equal(RoutineFrequency.matches(freq, "2026-07-29"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-08-01"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-07-23"), false);
});

test("matches: monthlyByDateは月末を超える指定を月末に丸める", () => {
  const freq = RoutineFrequency.monthlyByDate(31);
  assert.equal(RoutineFrequency.matches(freq, "2026-07-31"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-02-28"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-02-27"), false);
});

test("matches: monthlyByWeekは第N曜日と最終曜日を判定する", () => {
  // 2026-07: 月曜は 6, 13, 20, 27
  const second = RoutineFrequency.monthlyByWeek(2, 1);
  assert.equal(RoutineFrequency.matches(second, "2026-07-13"), true);
  assert.equal(RoutineFrequency.matches(second, "2026-07-20"), false);

  const last = RoutineFrequency.monthlyByWeek(-1, 1);
  assert.equal(RoutineFrequency.matches(last, "2026-07-27"), true);
  assert.equal(RoutineFrequency.matches(last, "2026-07-20"), false);
});

test("matches: monthlyLastDayは各月の最終日を判定する", () => {
  const freq = RoutineFrequency.monthlyLastDay();
  assert.equal(RoutineFrequency.matches(freq, "2026-07-31"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-07-30"), false);
  assert.equal(RoutineFrequency.matches(freq, "2026-02-28"), true);
});

test("matches: monthlyLastWeekdayは月末が土日なら直前の金曜になる", () => {
  const freq = RoutineFrequency.monthlyLastWeekday();
  // 2026-08-31は月曜なのでその日
  assert.equal(RoutineFrequency.matches(freq, "2026-08-31"), true);
  // 2026-05-31は日曜なので5-29(金)
  assert.equal(RoutineFrequency.matches(freq, "2026-05-29"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-05-31"), false);
  // 2026-02-28は土曜なので2-27(金)
  assert.equal(RoutineFrequency.matches(freq, "2026-02-27"), true);
  assert.equal(RoutineFrequency.matches(freq, "2026-02-28"), false);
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
