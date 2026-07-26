import type { Task } from "@task/domain";

// すべての未完了タスクが見積時間どおりに終わったと仮定した場合の終了予定時刻。
export function estimatedFinishAt(tasks: readonly Task[], now: Date): Date {
  const remainingMinutes = tasks
    .filter((t) => t.finishedAt === null)
    .reduce((sum, t) => sum + t.estimatedMinutes, 0);
  return new Date(now.getTime() + remainingMinutes * 60_000);
}
