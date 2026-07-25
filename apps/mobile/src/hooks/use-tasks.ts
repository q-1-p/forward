import { type DailySection, Task } from "@task/domain";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

export function useTasks(date: string) {
  const [tasks, setTasks] = useState<readonly Task[]>([]);

  const refetch = useCallback(() => {
    api.getTasks(date).then(setTasks).catch(console.error);
  }, [date]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // 楽観更新の裏でAPIを呼び、失敗したらサーバーの状態に戻す
  const sync = (promise: Promise<unknown>) => {
    promise.catch((error) => {
      console.error(error);
      refetch();
    });
  };

  const updateTask = (updated: Task) => {
    setTasks((prev) =>
      prev.map((task) => (Task.equals(task, updated) ? updated : task)),
    );
  };

  const startTask = (taskId: Task["id"]) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask(Task.start(task, new Date().toISOString()));
    sync(api.startTask(taskId));
  };

  const finishTask = (
    taskId: Task["id"],
    isIrregular: boolean | null = null,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask(Task.finish(task, new Date().toISOString(), isIrregular));
    sync(api.finishTask(taskId, { isIrregular }));
  };

  const addTask = (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
  ) => {
    api
      .createTask({ title, estimatedMinutes, dailySectionId })
      .then((task) => setTasks((prev) => [...prev, task]))
      .catch(console.error);
  };

  const deleteTask = (taskId: Task["id"]) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    sync(api.deleteTask(taskId));
  };

  const updateTaskDetails = (
    taskId: Task["id"],
    changes: Pick<
      Task,
      | "title"
      | "estimatedMinutes"
      | "dailySectionId"
      | "startedAt"
      | "finishedAt"
    >,
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    const updated = { ...task, ...changes };

    if (updated.startedAt === null) {
      updateTask(updated);
      sync(api.updateTask(taskId, changes));
      return;
    }

    const others = tasks.filter(
      (t) => t.id !== taskId && t.dailySectionId !== updated.dailySectionId,
    );
    const sectionTasks = tasks
      .filter(
        (t) => t.id !== taskId && t.dailySectionId === updated.dailySectionId,
      )
      .sort((a, b) => a.order - b.order);
    const reordered = [...sectionTasks, updated]
      .sort((a, b) => a.order - b.order)
      .sort((a, b) => {
        if (a.startedAt === null || b.startedAt === null) return 0;
        return a.startedAt.localeCompare(b.startedAt);
      })
      .map((t, order) => ({ ...t, order }));

    setTasks([...others, ...reordered]);
    sync(api.updateTask(taskId, changes));
    sync(
      api.reorderTasks(
        updated.dailySectionId,
        reordered.map((t) => t.id),
      ),
    );
  };

  const moveTask = (
    taskId: Task["id"],
    toDailySectionId: DailySection["id"],
    toIndex: number,
  ) => {
    const moving = tasks.find((t) => t.id === taskId);
    if (moving === undefined) return;

    const others = tasks.filter(
      (t) => t.id !== taskId && t.dailySectionId !== toDailySectionId,
    );
    const targetTasks = tasks
      .filter((t) => t.dailySectionId === toDailySectionId && t.id !== taskId)
      .sort((a, b) => a.order - b.order);
    targetTasks.splice(toIndex, 0, {
      ...moving,
      dailySectionId: toDailySectionId,
    });
    const reordered = targetTasks.map((t, order) => ({ ...t, order }));

    setTasks([...others, ...reordered]);
    sync(
      api.reorderTasks(
        toDailySectionId,
        reordered.map((t) => t.id),
      ),
    );
  };

  const setTaskIrregular = (taskId: Task["id"], isIrregular: boolean) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    updateTask({ ...task, isIrregular });
    sync(api.updateTask(taskId, { isIrregular }));
  };

  return {
    tasks,
    startTask,
    finishTask,
    addTask,
    updateTaskDetails,
    setTaskIrregular,
    deleteTask,
    moveTask,
    refetch,
  };
}
