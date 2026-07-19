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
};
