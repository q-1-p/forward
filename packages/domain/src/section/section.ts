import { SectionId } from "./section-id.js";
import type { SectionTimeRange } from "./section-time-range.js";

export type Section = Readonly<{
  id: SectionId;
  name: string;
  timeRange: SectionTimeRange;
}>;

export const Section = {
  create: (input: { name: string; timeRange: SectionTimeRange }): Section => ({
    id: SectionId(crypto.randomUUID()),
    ...input,
  }),

  equals: (a: Section, b: Section): boolean => a.id === b.id,
};
