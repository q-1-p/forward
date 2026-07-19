import { type DailySection, Task } from "@task/domain";
import { useState } from "react";
import { initialTasks } from "../mock-data";

export function useTasks() {
  const [tasks, setTasks] = useState<readonly Task[]>(initialTasks);

  const updateTask = (updated: Task) => {
    setTasks((prev) =>
      prev.map((task) => (Task.equals(task, updated) ? updated : task)),
    );
  };

  const startTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask(Task.start(task, new Date().toISOString()));
  };

  const finishTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask(Task.finish(task, new Date().toISOString()));
  };

  const addTask = (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
  ) => {
    const order = tasks.filter(
      (t) => t.dailySectionId === dailySectionId,
    ).length;
    setTasks((prev) => [
      ...prev,
      Task.create({ title, estimatedMinutes, dailySectionId, order }),
    ]);
  };

  const updateTaskDetails = (
    taskId: Task["id"],
    changes: Pick<Task, "title" | "estimatedMinutes" | "dailySectionId">,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask({ ...task, ...changes });
  };

  return { tasks, startTask, finishTask, addTask, updateTaskDetails };
}
