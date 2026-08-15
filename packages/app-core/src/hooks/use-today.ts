import type { Routine, Task } from "@task/domain";
import { api } from "../lib/api";
import { nextTaskOf, runningTaskOf } from "../lib/running-task";
import { type RoutineChanges, useRoutines } from "./use-routines";
import { useSections } from "./use-sections";
import { useTasks } from "./use-tasks";
import { useTodaySections } from "./use-today-sections";

// 指定日の画面が必要とするデータと操作。
// タスクとルーチンの両方が変わる操作（ルーチン化・ルーチン名の波及）の後始末もここで閉じる
export function useToday(date: string) {
  const {
    sections,
    refetch: refetchSections,
    ...sectionActions
  } = useSections();
  const { dailySections, refetch: refetchDailySections } =
    useTodaySections(date);
  const {
    tasks,
    refetch: refetchTasks,
    ...taskActions
  } = useTasks(date, dailySections);
  const {
    routines,
    updateRoutine,
    refetch: refetchRoutines,
    ...routineActions
  } = useRoutines(sections);

  // 実行中タスクは日付を跨いで探さない（表示中の日付のタスクだけを対象にする）
  const runningTask = runningTaskOf(tasks);
  const nextTask =
    runningTask === null ? null : nextTaskOf(tasks, dailySections, runningTask);

  return {
    sections,
    dailySections,
    tasks,
    routines,
    runningTask,
    nextTask,
    ...sectionActions,
    ...taskActions,
    ...routineActions,

    // 名前変更が未来のタスクに波及するため、更新後にタスクを取り直す
    updateRoutine: (routineId: Routine["id"], changes: RoutineChanges) =>
      updateRoutine(routineId, changes).then(refetchTasks),

    // ルーチン化はタスク側（routine_idの紐付け）とルーチン側の両方を変える
    convertTaskToRoutine: (taskId: Task["id"], input: RoutineChanges) => {
      api
        .convertTaskToRoutine(taskId, input)
        .then(() => {
          refetchTasks();
          refetchRoutines();
        })
        .catch(console.error);
    },

    // 表示中の画面に関わらず全データを取り直す（他端末での変更を含めて最新にする）
    refreshAll: () =>
      Promise.all([
        refetchSections(),
        refetchDailySections(),
        refetchTasks(),
        refetchRoutines(),
      ]),
  };
}
