import { DailySection, Task } from "@task/domain";
import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useState,
} from "react";
import { api } from "../lib/api";
import { toTimeInputValue } from "../lib/format";
import { orderTasksInSection } from "../lib/task-order";

type TaskContext = {
  tasks: readonly Task[];
  dailySections: readonly DailySection[];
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

// 完了時に記録するイレギュラー。ルーチンタスクは「通常どおり」から始め、
// 申告があとから来たら setTaskIrregular で覆す。ルーチン以外は常にnull
const initialIrregularOf = (task: Task): boolean | null =>
  task.routineId === null ? null : false;

// 別セクションへ移す。移動先では既存のorderが意味を持たないので末尾扱いにする
const movedTo = (task: Task, dailySectionId: DailySection["id"]): Task =>
  task.dailySectionId === dailySectionId
    ? task
    : { ...task, dailySectionId, order: Number.MAX_SAFE_INTEGER };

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

// 実際に着手した時間帯のセクションへ移してから、そのセクション内を並べ替える
const startNow = (ctx: TaskContext, task: Task) => {
  const now = new Date();
  const current = DailySection.findForTime(
    ctx.dailySections,
    toTimeInputValue(now.toISOString()),
  );
  const moved = current === undefined ? task : movedTo(task, current.id);

  ctx.sync(api.startTask(task.id));
  applySectionOrder(ctx, Task.start(moved, now.toISOString()));
};

const progressActions = (ctx: TaskContext) => ({
  startTask: (taskId: Task["id"]) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    startNow(ctx, task);
  },

  // 完了済みタスクをもう一度やるとき。実績を残したいので元のタスクには触れず、
  // 同じ内容の新しいタスクを作ってその場で開始する。
  // 見積は「元の見積 - 実績」（残り時間）にして、続きをやる想定に合わせる
  restartTask: (taskId: Task["id"]) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;

    api
      .createTask({
        title: task.title,
        estimatedMinutes: Task.remainingMinutes(task),
        dailySectionId: task.dailySectionId,
        routineId: task.routineId,
      })
      .then((created) => startNow(ctx, created))
      .catch(console.error);
  },

  finishTask: (taskId: Task["id"]) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    if (task === undefined) return;
    const isIrregular = initialIrregularOf(task);
    replaceTask(ctx, Task.finish(task, new Date().toISOString(), isIrregular));
    ctx.sync(api.finishTask(taskId, { isIrregular }));
  },

  // 実行中タスクを完了して、続けて次のタスクを開始する（フッターの「次へ」）。
  // 完了を反映した一覧を渡してから開始する（開始時の並べ替えで完了が消えないように）
  finishAndStartNext: (taskId: Task["id"], nextTaskId: Task["id"]) => {
    const task = ctx.tasks.find((t) => t.id === taskId);
    const next = ctx.tasks.find((t) => t.id === nextTaskId);
    if (task === undefined || next === undefined) return;

    const isIrregular = initialIrregularOf(task);
    const finished = Task.finish(task, new Date().toISOString(), isIrregular);
    ctx.sync(api.finishTask(taskId, { isIrregular }));
    startNow(
      {
        ...ctx,
        tasks: ctx.tasks.map((t) => (Task.equals(t, finished) ? finished : t)),
      },
      next,
    );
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
    const updated = {
      ...movedTo(task, changes.dailySectionId),
      ...changes,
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

// dailySectionsは、開始時に「今の時間帯のセクション」へ移すために必要
export function useTasks(date: string, dailySections: readonly DailySection[]) {
  const [tasks, setTasks] = useState<readonly Task[]>([]);

  const refetch = useCallback(
    () => api.getTasks(date).then(setTasks).catch(console.error),
    [date],
  );

  useEffect(() => {
    refetch();
  }, [refetch]);

  const ctx: TaskContext = {
    tasks,
    dailySections,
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
