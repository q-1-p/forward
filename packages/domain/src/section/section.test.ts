import assert from "node:assert/strict";
import { test } from "node:test";
import { Section } from "./section.js";
import { SectionTimeRange } from "./section-time-range.js";

test("SectionTimeRange.ofは開始が終了以降だと拒否する", () => {
  assert.throws(() => SectionTimeRange.of("12:00", "06:00"));
  assert.throws(() => SectionTimeRange.of("06:00", "06:00"));
});

test("Section.equalsはidで比較する", () => {
  const a = Section.create({
    name: "午前",
    timeRange: SectionTimeRange.of("06:00", "12:00"),
  });
  const b = { ...a, name: "午後" };
  assert.equal(Section.equals(a, b), true);
});
