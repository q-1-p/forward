export type RoutineFrequency =
  | Readonly<{ type: "daily" }>
  | Readonly<{ type: "weekly"; daysOfWeek: readonly number[] }> // 0=日 ... 6=土
  | Readonly<{ type: "interval"; days: number; startDate: string }> // startDate起点にdays日おき
  | Readonly<{ type: "monthlyByDate"; dayOfMonth: number }> // 毎月N日（月末超過は月末に丸める）
  | Readonly<{ type: "monthlyByWeek"; week: number; dayOfWeek: number }> // 第N曜日。week=-1は最終週
  | Readonly<{ type: "monthlyLastDay" }> // 毎月最終日
  | Readonly<{ type: "monthlyLastWeekday" }>; // 毎月最終平日（月〜金。祝日は考慮しない）

const assertDayOfWeek = (day: number) => {
  if (!Number.isInteger(day) || day < 0 || day > 6) {
    throw new Error(`invalid day of week: ${day}`);
  }
};

const daysInMonth = (year: number, month: number) =>
  new Date(year, month, 0).getDate();

// 月末から遡って最初の平日（月〜金）。祝日は考慮しない
const lastWeekday = (year: number, month: number) => {
  const last = daysInMonth(year, month);
  const dayOfWeek = new Date(year, month - 1, last).getDay();
  if (dayOfWeek === 0) return last - 2;
  if (dayOfWeek === 6) return last - 1;
  return last;
};

// UTC基準で日数差を取る（ローカル時刻だとDSTで1日ずれる）
const diffDays = (from: string, to: string) => {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return (
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) /
    (24 * 60 * 60 * 1000)
  );
};

export const RoutineFrequency = {
  daily: (): RoutineFrequency => ({ type: "daily" }),

  weekly: (daysOfWeek: readonly number[]): RoutineFrequency => {
    const unique = [...new Set(daysOfWeek)].sort();
    if (unique.length === 0) {
      throw new Error("weekly frequency requires at least one day");
    }
    for (const day of unique) assertDayOfWeek(day);
    return { type: "weekly", daysOfWeek: unique };
  },

  interval: (days: number, startDate: string): RoutineFrequency => {
    if (!Number.isInteger(days) || days < 1) {
      throw new Error(`invalid interval days: ${days}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      throw new Error(`invalid start date: ${startDate}`);
    }
    return { type: "interval", days, startDate };
  },

  monthlyByDate: (dayOfMonth: number): RoutineFrequency => {
    if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
      throw new Error(`invalid day of month: ${dayOfMonth}`);
    }
    return { type: "monthlyByDate", dayOfMonth };
  },

  monthlyByWeek: (week: number, dayOfWeek: number): RoutineFrequency => {
    if (!Number.isInteger(week) || week < -1 || week === 0 || week > 5) {
      throw new Error(`invalid week: ${week}`);
    }
    assertDayOfWeek(dayOfWeek);
    return { type: "monthlyByWeek", week, dayOfWeek };
  },

  monthlyLastDay: (): RoutineFrequency => ({ type: "monthlyLastDay" }),

  monthlyLastWeekday: (): RoutineFrequency => ({ type: "monthlyLastWeekday" }),

  // dateは"YYYY-MM-DD"
  matches: (frequency: RoutineFrequency, date: string): boolean => {
    const [year, month, day] = date.split("-").map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();
    switch (frequency.type) {
      case "daily":
        return true;
      case "weekly":
        return frequency.daysOfWeek.includes(dayOfWeek);
      case "interval": {
        const elapsed = diffDays(frequency.startDate, date);
        return elapsed >= 0 && elapsed % frequency.days === 0;
      }
      case "monthlyByDate":
        return day === Math.min(frequency.dayOfMonth, daysInMonth(year, month));
      case "monthlyByWeek":
        return (
          dayOfWeek === frequency.dayOfWeek &&
          (frequency.week === -1
            ? day + 7 > daysInMonth(year, month)
            : Math.floor((day - 1) / 7) + 1 === frequency.week)
        );
      case "monthlyLastDay":
        return day === daysInMonth(year, month);
      case "monthlyLastWeekday":
        return day === lastWeekday(year, month);
    }
  },

  // ファクトリ経由の値はキー順・曜日順が揃うためJSON比較で足りる
  equals: (a: RoutineFrequency, b: RoutineFrequency): boolean =>
    JSON.stringify(a) === JSON.stringify(b),
};
