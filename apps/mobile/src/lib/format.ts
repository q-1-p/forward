import type { RoutineFrequency } from "@task/domain";

export function formatTime(iso: string | null): string {
  if (iso === null) return "--:--";
  return new Date(iso).toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "--";
  return `${Math.round(minutes)}分`;
}

export function formatDateLabel(date: Date): string {
  return new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

// 端末のローカルタイムゾーンでの今日の日付（YYYY-MM-DD）。
// toISOString()はUTC日付になり、JSTの深夜〜午前9時に前日を返すため使わない。
export function todayString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export function formatFrequency(frequency: RoutineFrequency): string {
  if (frequency.type === "daily") return "毎日";
  return frequency.daysOfWeek.map((day) => DAY_LABELS[day]).join("・");
}
