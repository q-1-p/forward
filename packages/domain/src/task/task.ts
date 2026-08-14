import type { RoutineId } from "../routine/routine-id.js";
import type { DailySectionId } from "../section/daily-section-id.js";
import { TaskId } from "./task-id.js";

export type Task = Readonly<{
  id: TaskId;
  routineId: RoutineId | null;
  dailySectionId: DailySectionId;
  order: number; // 同じdailySectionId内での実行順
  title: string;
  estimatedMinutes: number;
  startedAt: string | null; // ISO 8601
  finishedAt: string | null; // ISO 8601
  isIrregular: boolean | null; // 完了時に記録。ルーチンタスク以外は常にnull
}>;

export const Task = {
  create: (input: {
    title: string;
    estimatedMinutes: number;
    dailySectionId: DailySectionId;
    order: number;
    routineId?: RoutineId | null;
  }): Task => ({
    id: TaskId(crypto.randomUUID()),
    title: input.title,
    estimatedMinutes: input.estimatedMinutes,
    dailySectionId: input.dailySectionId,
    order: input.order,
    startedAt: null,
    finishedAt: null,
    isIrregular: null,
    routineId: input.routineId ?? null,
  }),

  equals: (a: Task, b: Task): boolean => a.id === b.id,

  start: (task: Task, startedAt: string): Task => ({ ...task, startedAt }),

  finish: (
    task: Task,
    finishedAt: string,
    isIrregular: boolean | null = null,
  ): Task => {
    if (task.startedAt === null)
      throw new Error(`task not started: ${task.id}`);
    if (finishedAt <= task.startedAt) {
      throw new Error(`invalid time range: ${task.startedAt}-${finishedAt}`);
    }
    return { ...task, finishedAt, isIrregular };
  },

  actualMinutes: (task: Task): number | null => {
    if (task.startedAt === null || task.finishedAt === null) return null;
    return (Date.parse(task.finishedAt) - Date.parse(task.startedAt)) / 60_000;
  },

  // 見積のうち消化しきれずに残っている分。続きをやるタスクの見積に使う。
  // 見積を超過していた場合は0（マイナスの見積を作らない）
  remainingMinutes: (task: Task): number => {
    const actual = Task.actualMinutes(task);
    if (actual === null) return task.estimatedMinutes;
    return Math.max(0, Math.round(task.estimatedMinutes - actual));
  },
};
