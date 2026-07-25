import { DailySectionId } from "./daily-section-id.js";
import type { SectionId } from "./section-id.js";

export type DailySection = Readonly<{
  id: DailySectionId;
  sectionId: SectionId;
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:MM"
}>;

export const DailySection = {
  create: (input: {
    sectionId: SectionId;
    date: string;
    time: string;
  }): DailySection => ({
    id: DailySectionId(crypto.randomUUID()),
    ...input,
  }),

  equals: (a: DailySection, b: DailySection): boolean => a.id === b.id,

  // 指定時刻("HH:MM")が属するセクションを、開始時刻がその時刻以前で最も遅いものとして求める。
  // どのセクションの開始時刻より前（深夜帯など）の場合は最も遅いセクションにフォールバックする。
  findForTime: (
    dailySections: readonly DailySection[],
    time: string,
  ): DailySection | undefined => {
    const sorted = [...dailySections].sort((a, b) =>
      a.time.localeCompare(b.time),
    );
    return (
      [...sorted].reverse().find((ds) => ds.time <= time) ??
      sorted[sorted.length - 1]
    );
  },
};
