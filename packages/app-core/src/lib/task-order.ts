import type { Task } from "@task/domain";

// セクション内の並び順を「開始時刻の昇順、未開始は後ろ」に整え、orderを0..nで振り直す。
// 未開始タスク同士は元のorder（手動で並べ替えた順）を保つ。
export function orderTasksInSection(tasks: readonly Task[]): Task[] {
  return tasks
    .slice()
    .sort((a, b) => a.order - b.order)
    .sort((a, b) => {
      if (a.startedAt === null && b.startedAt === null) return 0;
      if (a.startedAt === null) return 1;
      if (b.startedAt === null) return -1;
      return a.startedAt.localeCompare(b.startedAt);
    })
    .map((task, order) => ({ ...task, order }));
}
