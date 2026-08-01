import type { SectionId } from "../section/section-id.js";
import type { Task } from "../task/task.js";
import type { RoutineFrequency } from "./routine-frequency.js";
import { RoutineId } from "./routine-id.js";

export type Routine = Readonly<{
  id: RoutineId;
  sectionId: SectionId;
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string; // "HH:MM"
  frequency: RoutineFrequency;
  enabled: boolean; // 無効ならタスクを自動生成しない
}>;

export const Routine = {
  create: (input: {
    sectionId: SectionId;
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
    enabled?: boolean;
  }): Routine => ({
    id: RoutineId(crypto.randomUUID()),
    ...input,
    enabled: input.enabled ?? true,
  }),

  equals: (a: Routine, b: Routine): boolean => a.id === b.id,

  // tasksはこのルーチンから生成されたタスクに絞り込んで渡すこと
  irregularRate: (tasks: readonly Task[]): number | null => {
    const recorded = tasks.filter((t) => t.isIrregular !== null);
    if (recorded.length === 0) return null;
    return (
      recorded.filter((t) => t.isIrregular === true).length / recorded.length
    );
  },
};
