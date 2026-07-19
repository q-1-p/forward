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
