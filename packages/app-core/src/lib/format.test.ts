import assert from "node:assert/strict";
import { test } from "node:test";
import { combineDateAndTime, formatTime, toTimeInputValue } from "./format.js";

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

test("formatTimeは既定で分まで、withSecondsで秒まで出す", () => {
  const iso = new Date(2026, 6, 28, 9, 5, 7).toISOString();
  assert.equal(formatTime(iso), "09:05");
  assert.equal(formatTime(iso, true), "09:05:07");
  assert.equal(formatTime(null), "--:--");
  assert.equal(formatTime(null, true), "--:--:--");
});
