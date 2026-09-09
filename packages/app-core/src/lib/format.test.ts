import assert from "node:assert/strict";
import { test } from "node:test";
import {
  combineDateAndTime,
  formatDuration,
  formatTime,
  shiftToDate,
  toTimeInputValue,
} from "./format.js";

test("toTimeInputValueは既定で分まで、withSecondsで秒まで返す", () => {
  const iso = new Date(2026, 6, 28, 9, 5, 7).toISOString();
  assert.equal(toTimeInputValue(iso), "09:05");
  assert.equal(toTimeInputValue(iso, true), "09:05:07");
  assert.equal(toTimeInputValue(null, true), "");
});

test("toTimeInputValue(秒あり)とcombineDateAndTimeは秒を保って往復する", () => {
  const iso = new Date(2026, 6, 28, 9, 5, 7).toISOString();
  assert.equal(
    combineDateAndTime("2026-07-28", toTimeInputValue(iso, true)),
    iso,
  );
});

test("combineDateAndTimeは秒なしの時刻を0秒として扱う", () => {
  assert.equal(
    combineDateAndTime("2026-07-28", "09:05"),
    new Date(2026, 6, 28, 9, 5, 0).toISOString(),
  );
});

test("shiftToDateは時刻を保ったまま日付だけを差し替える", () => {
  const iso = new Date(2026, 6, 28, 9, 5, 7).toISOString();
  assert.equal(
    shiftToDate(iso, "2026-07-29"),
    new Date(2026, 6, 29, 9, 5, 7).toISOString(),
  );
  assert.equal(shiftToDate(null, "2026-07-29"), null);
});

test("formatTimeは既定で分まで、withSecondsで秒まで出す", () => {
  const iso = new Date(2026, 6, 28, 9, 5, 7).toISOString();
  assert.equal(formatTime(iso), "09:05");
  assert.equal(formatTime(iso, true), "09:05:07");
  assert.equal(formatTime(null), "--:--");
  assert.equal(formatTime(null, true), "--:--:--");
});

test("formatDurationは符号なしのHH:MM:SSにする", () => {
  assert.equal(formatDuration(0), "00:00:00");
  assert.equal(formatDuration(59.9), "00:00:59");
  assert.equal(formatDuration(887), "00:14:47");
  assert.equal(formatDuration(3725), "01:02:05");
  assert.equal(formatDuration(-887), "00:14:47");
});
