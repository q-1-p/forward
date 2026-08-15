import type { DailySection, Task } from "@task/domain";

// 実行中（開始済み・未完了）のタスク。同時に複数あるときは最後に開始したものを見る
export function runningTaskOf(tasks: readonly Task[]): Task | null {
  return tasks
    .filter((t) => t.startedAt !== null && t.finishedAt === null)
    .reduce<Task | null>(
      (latest, task) =>
        latest === null || (task.startedAt ?? "") > (latest.startedAt ?? "")
          ? task
          : latest,
      null,
    );
}

// 実行中タスクの次にやる未着手タスク。セクションを時刻順に見て、
// 実行中タスクのセクション以降で最初に来る未着手タスクを返す
export function nextTaskOf(
  tasks: readonly Task[],
  dailySections: readonly DailySection[],
  current: Task,
): Task | null {
  const sectionOrder = [...dailySections]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((ds) => ds.id);
  const sectionIndexOf = (task: Task) =>
    sectionOrder.indexOf(task.dailySectionId);
  const currentSectionIndex = sectionIndexOf(current);

  return (
    tasks
      .filter(
        (t) => t.startedAt === null && sectionIndexOf(t) >= currentSectionIndex,
      )
      .sort(
        (a, b) => sectionIndexOf(a) - sectionIndexOf(b) || a.order - b.order,
      )[0] ?? null
  );
}

// 開始してからの経過秒数。未開始なら0
export function elapsedSecondsOf(task: Task, now: Date): number {
  if (task.startedAt === null) return 0;
  return Math.max(0, (now.getTime() - Date.parse(task.startedAt)) / 1000);
}
