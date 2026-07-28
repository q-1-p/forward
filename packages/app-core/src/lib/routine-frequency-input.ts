import { RoutineFrequency } from "@task/domain";
import { parseDateString, todayString } from "./format";

export type RoutineFrequencyType = RoutineFrequency["type"];

export const FREQUENCY_TYPE_LABELS: Record<RoutineFrequencyType, string> = {
  daily: "毎日",
  weekly: "曜日指定",
  interval: "x日おき",
  monthlyByDate: "毎月N日",
  monthlyByWeek: "毎月第N曜日",
  monthlyLastDay: "毎月最終日",
  monthlyLastWeekday: "毎月最終平日",
};

// -1は最終週
export const WEEK_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 1, label: "第1" },
  { value: 2, label: "第2" },
  { value: 3, label: "第3" },
  { value: 4, label: "第4" },
  { value: 5, label: "第5" },
  { value: -1, label: "最終" },
];

// 頻度種別を切り替えた直後の値。常に妥当な値になるよう今日を既定値にする
export function defaultFrequency(type: RoutineFrequencyType): RoutineFrequency {
  const today = todayString();
  const dayOfMonth = parseDateString(today).getDate();
  const dayOfWeek = parseDateString(today).getDay();
  switch (type) {
    case "daily":
      return RoutineFrequency.daily();
    case "weekly":
      return RoutineFrequency.weekly([dayOfWeek]);
    case "interval":
      return RoutineFrequency.interval(2, today);
    case "monthlyByDate":
      return RoutineFrequency.monthlyByDate(dayOfMonth);
    case "monthlyByWeek":
      return RoutineFrequency.monthlyByWeek(
        Math.floor((dayOfMonth - 1) / 7) + 1,
        dayOfWeek,
      );
    case "monthlyLastDay":
      return RoutineFrequency.monthlyLastDay();
    case "monthlyLastWeekday":
      return RoutineFrequency.monthlyLastWeekday();
  }
}
