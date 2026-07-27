import assert from "node:assert/strict";
import { test } from "node:test";
import { DailySection } from "./daily-section.js";
import { SectionId } from "./section-id.js";

test("DailySection.equalsはidで比較する", () => {
  const sectionId = SectionId("section-1");
  const a = DailySection.create({
    sectionId,
    date: "2026-07-19",
    time: "06:00",
  });
  const b = { ...a, date: "2026-07-20" };
  assert.equal(DailySection.equals(a, b), true);
});

test("DailySection.findForTimeは指定時刻直前で最も遅いセクションを返す", () => {
  const morning = DailySection.create({
    sectionId: SectionId("section-morning"),
    date: "2026-07-25",
    time: "06:00",
  });
  const noon = DailySection.create({
    sectionId: SectionId("section-noon"),
    date: "2026-07-25",
    time: "12:00",
  });
  const night = DailySection.create({
    sectionId: SectionId("section-night"),
    date: "2026-07-25",
    time: "20:00",
  });
  const dailySections = [night, morning, noon];

  assert.equal(DailySection.findForTime(dailySections, "13:30"), noon);
});

test("DailySection.findForTimeは秒つきの時刻でもセクション境界を正しく判定する", () => {
  const morning = DailySection.create({
    sectionId: SectionId("section-morning"),
    date: "2026-07-25",
    time: "06:00",
  });
  const noon = DailySection.create({
    sectionId: SectionId("section-noon"),
    date: "2026-07-25",
    time: "12:00",
  });
  const dailySections = [morning, noon];

  assert.equal(DailySection.findForTime(dailySections, "11:59:59"), morning);
  assert.equal(DailySection.findForTime(dailySections, "12:00:00"), noon);
});

test("DailySection.findForTimeはどのセクションより前の時刻なら最も遅いセクションを返す", () => {
  const morning = DailySection.create({
    sectionId: SectionId("section-morning"),
    date: "2026-07-25",
    time: "06:00",
  });
  const night = DailySection.create({
    sectionId: SectionId("section-night"),
    date: "2026-07-25",
    time: "20:00",
  });

  assert.equal(DailySection.findForTime([morning, night], "02:00"), night);
});
