import { SectionId } from "./section-id.js";

export type Section = Readonly<{
  id: SectionId;
  name: string;
  time: string; // "HH:MM"
}>;

export const Section = {
  create: (input: { name: string; time: string }): Section => ({
    id: SectionId(crypto.randomUUID()),
    ...input,
  }),

  equals: (a: Section, b: Section): boolean => a.id === b.id,
};
