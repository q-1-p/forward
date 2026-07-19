export type SectionTimeRange = Readonly<{ start: string; end: string }>;

export const SectionTimeRange = {
  of: (start: string, end: string): SectionTimeRange => {
    if (start >= end) throw new Error(`invalid time range: ${start}-${end}`);
    return { start, end };
  },
  equals: (a: SectionTimeRange, b: SectionTimeRange): boolean =>
    a.start === b.start && a.end === b.end,
};
