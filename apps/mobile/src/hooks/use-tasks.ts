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

  const deleteTask = (taskId: Task["id"]) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const updateTaskDetails = (
    taskId: Task["id"],
    changes: Pick<Task, "title" | "estimatedMinutes" | "dailySectionId">,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask({ ...task, ...changes });
  };

  const moveTask = (
    taskId: Task["id"],
    toDailySectionId: DailySection["id"],
    toIndex: number,
  ) => {
    setTasks((prev) => {
      const moving = prev.find((t) => t.id === taskId);
      if (moving === undefined) return prev;

      const others = prev.filter(
        (t) => t.id !== taskId && t.dailySectionId !== toDailySectionId,
      );
      const targetTasks = prev
        .filter((t) => t.dailySectionId === toDailySectionId && t.id !== taskId)
        .sort((a, b) => a.order - b.order);
      targetTasks.splice(toIndex, 0, {
        ...moving,
        dailySectionId: toDailySectionId,
      });

      return [...others, ...targetTasks.map((t, order) => ({ ...t, order }))];
    });
  };

  return {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    deleteTask,
    moveTask,
  };
}
