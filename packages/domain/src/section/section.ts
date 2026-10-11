export type Section = Readonly<{
  time: string; // ID
  name: string;
}>;

export const Section = {
  create: (input: { name: string; time: string }): Section => ({
    ...input,
  }),

  equals: (a: Section, b: Section): boolean => a.time === b.time,
};
