export type RoutineFrequency =
  | Readonly<{ type: "daily" }>
  | Readonly<{ type: "weekly"; daysOfWeek: readonly number[] }>; // 0=日 ... 6=土

export const RoutineFrequency = {
  daily: (): RoutineFrequency => ({ type: "daily" }),

  weekly: (daysOfWeek: readonly number[]): RoutineFrequency => {
    const unique = [...new Set(daysOfWeek)].sort();
    if (unique.length === 0) {
      throw new Error("weekly frequency requires at least one day");
    }
    if (unique.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
      throw new Error(`invalid day of week: ${daysOfWeek}`);
    }
    return { type: "weekly", daysOfWeek: unique };
  },

  equals: (a: RoutineFrequency, b: RoutineFrequency): boolean => {
    if (a.type !== b.type) return false;
    if (a.type === "daily") return true;
    return (
      JSON.stringify(a.daysOfWeek) ===
      JSON.stringify(
        (b as Extract<RoutineFrequency, { type: "weekly" }>).daysOfWeek,
      )
    );
  },
};
