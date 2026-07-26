import type { Task } from "@task/domain";

export type TaskStatus = "todo" | "doing" | "done";

export function statusOf(task: Task): TaskStatus {
  if (task.finishedAt !== null) return "done";
  if (task.startedAt !== null) return "doing";
  return "todo";
}
