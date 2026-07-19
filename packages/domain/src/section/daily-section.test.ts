import assert from "node:assert/strict";
import { test } from "node:test";
import { DailySection } from "./daily-section.js";
import { SectionId } from "./section-id.js";
import { SectionTimeRange } from "./section-time-range.js";

test("DailySection.equalsはidで比較する", () => {
  const sectionId = SectionId("section-1");
  const a = DailySection.create({
    sectionId,
    date: "2026-07-19",
    timeRange: SectionTimeRange.of("06:00", "12:00"),
  });
  const b = { ...a, date: "2026-07-20" };
  assert.equal(DailySection.equals(a, b), true);
});
