import type { Task } from "@task/domain";

// 直前に終わったタスクの終了時刻（ISO 8601）。記録の切れ目を埋めるため、
// 開始時刻の入力値として使う。セクションは跨いで探す（実際の時系列で「前」を見るため）。
// 自分に終了時刻があるときは、それより後に終わったタスクは「前」とみなさない
export function previousFinishedAtOf(
  tasks: readonly Task[],
  task: Task,
): string | null {
  return tasks
    .filter(
      (t) =>
        t.id !== task.id &&
        t.finishedAt !== null &&
        (task.finishedAt === null || t.finishedAt < task.finishedAt),
    )
    .reduce<string | null>((latest, t) => {
      const finishedAt = t.finishedAt ?? "";
      return latest === null || finishedAt > latest ? finishedAt : latest;
    }, null);
}
