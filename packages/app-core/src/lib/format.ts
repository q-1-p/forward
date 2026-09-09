import type { RoutineFrequency } from "@task/domain";

// withSeconds は実績時刻など秒に意味がある場所だけで使う（見積ベースの予定時刻は分まで）
export function formatTime(iso: string | null, withSeconds = false): string {
  if (iso === null) return withSeconds ? "--:--:--" : "--:--";
  return new Date(iso).toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" as const } : {}),
    hour12: false,
  });
}

// input type="time" 用にISO文字列からローカル時刻を取り出す。
// withSeconds は step=1 の入力欄（実績時刻）だけで使う。分までの欄に秒を渡すと丸められて消える
export function toTimeInputValue(
  iso: string | null,
  withSeconds = false,
): string {
  if (iso === null) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withSeconds ? `${hhmm}:${pad(d.getSeconds())}` : hhmm;
}

// "YYYY-MM-DD"の日付と"HH:MM[:SS]"の時刻をローカルタイムゾーンで合成しISO文字列にする
export function combineDateAndTime(dateStr: string, time: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min, sec] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, min, sec ?? 0).toISOString();
}

// 時刻はそのままに日付だけを差し替える。タスクを別の日へ移すときに実績時刻を連れていく用
export function shiftToDate(iso: string | null, date: string): string | null {
  if (iso === null) return null;
  return combineDateAndTime(date, toTimeInputValue(iso, true));
}

// 経過時間・残り時間の表示（HH:MM:SS）。符号は用途によって意味が変わるため呼び出し側で付ける
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(Math.abs(seconds)));
  const pad = (n: number) => String(n).padStart(2, "0");
  return [total / 3600, (total / 60) % 60, total % 60]
    .map((n) => pad(Math.floor(n)))
    .join(":");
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

// 端末のローカルタイムゾーンでの日付（YYYY-MM-DD）。
// toISOString()はUTC日付になり、JSTの深夜〜午前9時に前日を返すため使わない。
function toDateString(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

// "YYYY-MM-DD"をローカルタイムゾーンのDateとして解釈する。
// new Date("YYYY-MM-DD")はUTC解釈になるため使わない。
export function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return toDateString(new Date(y, m - 1, d + days));
}

export const DAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

export function formatFrequency(frequency: RoutineFrequency): string {
  switch (frequency.type) {
    case "daily":
      return "毎日";
    case "weekly":
      return frequency.daysOfWeek.map((day) => DAY_LABELS[day]).join("・");
    case "interval":
      return `${frequency.days}日おき`;
    case "monthlyByDate":
      return `毎月${frequency.dayOfMonth}日`;
    case "monthlyByWeek":
      return `毎月${frequency.week === -1 ? "最終" : `第${frequency.week}`}${
        DAY_LABELS[frequency.dayOfWeek]
      }曜`;
    case "monthlyLastDay":
      return "毎月最終日";
    case "monthlyLastWeekday":
      return "毎月最終平日";
  }
}
