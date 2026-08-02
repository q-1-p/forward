import { type DailySection, Task } from "@task/domain";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
} from "react";
import { api } from "../lib/api";
import { orderTasksInSection } from "../lib/task-order";

type TaskContext = {
  tasks: readonly Task[];
  setTasks: Dispatch<SetStateAction<readonly Task[]>>;
  // 楽観更新の裏でAPIを呼び、失敗したらサーバーの状態に戻す
  sync: (promise: Promise<unknown>) => void;
};

const replaceTask = (ctx: TaskContext, updated: Task) => {
  ctx.setTasks((prev) =>
    prev.map((task) => (Task.equals(task, updated) ? updated : task)),
  );
};

// 対象タスクを除いた上で、指定セクション内のタスクをorder順に取り出す
const splitBySection = (
  tasks: readonly Task[],
  taskId: Task["id"],
  dailySectionId: DailySection["id"],
) => ({
  others: tasks.filter(
    (t) => t.id !== taskId && t.dailySectionId !== dailySectionId,
  ),
  sectionTasks: tasks
    .filter((t) => t.id !== taskId && t.dailySectionId === dailySectionId)
    .sort((a, b) => a.order - b.order),
});

// 更新後のタスクを含めてセクション内を並べ替え、サーバーのorderにも反映する
const applySectionOrder = (ctx: TaskContext, updated: Task) => {
  const { others, sectionTasks } = splitBySection(
    ctx.tasks,
    updated.id,
    updated.dailySectionId,
  );
  const reordered = orderTasksInSection([...sectionTasks, updated]);

  ctx.setTasks([...others, ...reordered]);
  ctx.sync(
    api.reorderTasks(
      updated.dailySectionId,
      reordered.map((t) => t.id),
    ),
  );
};

const progressActions = (ctx: TaskContext) => ({
  startTask: (taskId: Task["id"]) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    const started = Task.start(task, new Date().toISOString());
    ctx.sync(api.startTask(taskId));
    applySectionOrder(ctx, started);
  },

  finishTask: (taskId: Task["id"], isIrregular: boolean | null = null) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    replaceTask(ctx, Task.finish(task, new Date().toISOString(), isIrregular));
    ctx.sync(api.finishTask(taskId, { isIrregular }));
  },

  setTaskIrregular: (taskId: Task["id"], isIrregular: boolean) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    replaceTask(ctx, { ...task, isIrregular });
    ctx.sync(api.updateTask(taskId, { isIrregular }));
  },

  addTask: (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
    routineId: Task["routineId"] = null,
  ) => {
    api
      .createTask({ title, estimatedMinutes, dailySectionId, routineId })
      .then((task) => ctx.setTasks((prev) => [...prev, task]))
      .catch(console.error);
  },

  deleteTask: (taskId: Task["id"]) => {
    ctx.setTasks((prev) => prev.filter((t) => t.id !== taskId));
    ctx.sync(api.deleteTask(taskId));
  },
});

const orderingActions = (ctx: TaskContext) => ({
  updateTaskDetails: (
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
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    // 別セクションへ移した場合、移動先では既存のorderが意味を持たないので末尾扱いにする
    const movedToOtherSection = changes.dailySectionId !== task.dailySectionId;
    const updated = {
      ...task,
      ...changes,
      order: movedToOtherSection ? Number.MAX_SAFE_INTEGER : task.order,
    };

    ctx.sync(api.updateTask(taskId, changes));
    applySectionOrder(ctx, updated);
  },

  moveTask: (
    taskId: Task["id"],
    toDailySectionId: DailySection["id"],
    toIndex: number,
  ) => {
    const moving = ctx.tasks.find((t) => t.id === taskId);
    if (moving === undefined) return;

    const { others, sectionTasks } = splitBySection(
      ctx.tasks,
      taskId,
      toDailySectionId,
    );
    sectionTasks.splice(toIndex, 0, {
      ...moving,
      dailySectionId: toDailySectionId,
    });
    const reordered = sectionTasks.map((t, order) => ({ ...t, order }));

    ctx.setTasks([...others, ...reordered]);
    ctx.sync(
      api.reorderTasks(
        toDailySectionId,
        reordered.map((t) => t.id),
      ),
    );
  },
});

export function useTasks(date: string) {
  const [tasks, setTasks] = useState<readonly Task[]>([]);

  const refetch = useCallback(() => {
    api.getTasks(date).then(setTasks).catch(console.error);
  }, [date]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const ctx: TaskContext = {
    tasks,
    setTasks,
    sync: (promise) => {
      promise.catch((error) => {
        console.error(error);
        refetch();
      });
    },
  };

  return {
    tasks,
    ...progressActions(ctx),
    ...orderingActions(ctx),
    refetch,
  };
}
