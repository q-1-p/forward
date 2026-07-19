import { DailySectionId } from "./daily-section-id.js";
import type { SectionId } from "./section-id.js";
import type { SectionTimeRange } from "./section-time-range.js";

export type DailySection = Readonly<{
  id: DailySectionId;
  sectionId: SectionId;
  date: string; // "YYYY-MM-DD"
  timeRange: SectionTimeRange;
}>;

export const DailySection = {
  create: (input: {
    sectionId: SectionId;
    date: string;
    timeRange: SectionTimeRange;
  }): DailySection => ({
    id: DailySectionId(crypto.randomUUID()),
    ...input,
  }),

  equals: (a: DailySection, b: DailySection): boolean => a.id === b.id,
};
