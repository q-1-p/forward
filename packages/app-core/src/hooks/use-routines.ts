import type { Routine, RoutineFrequency } from "@task/domain";
import { useCallback } from "react";
import { api } from "../lib/api";
import { todayString } from "../lib/format";
import { useRemoteList } from "./use-remote-list";

export type RoutineChanges = {
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
  enabled: boolean;
};

// APIの並び順（有効が先、次に開始予定時刻の昇順）をクライアントでも再現し、
// 有効/無効の切り替えや開始予定時刻の変更を再取得なしで画面に反映する
const inDisplayOrder = (routines: readonly Routine[]) =>
  [...routines].sort(
    (a, b) =>
      Number(b.enabled) - Number(a.enabled) ||
      a.scheduledStartTime.localeCompare(b.scheduledStartTime),
  );

export function useRoutines() {
  const {
    items: routines,
    setItems: setRoutines,
    refetch,
    sync,
  } = useRemoteList(useCallback(() => api.getRoutines(), []));

  // 作成後のルーチンを返す（タスク追加から無効ルーチンを作る動線で、そのidをタスクに紐付ける）
  // 配置はscheduledStartTime基準でAPI側が決めるため、セクション指定は送らない
  const addRoutine = async (
    input: RoutineChanges,
  ): Promise<Routine | undefined> => {
    try {
      const routine = await api.createRoutine({ ...input });
      setRoutines((prev) => inDisplayOrder([...prev, routine]));
      return routine;
    } catch (error) {
      console.error(error);
      return undefined;
    }
  };

  // 名前を変えると、まだ着手していない今日以降の生成済みタスクの名前もAPI側で追随する。
  // 表示中のタスクを取り直せるよう、呼び出し側にAPI完了のPromiseを返す（失敗時もrejectしない）
  const updateRoutine = (
    routineId: Routine["id"],
    changes: RoutineChanges,
  ): Promise<void> => {
    setRoutines((prev) =>
      inDisplayOrder(
        prev.map((routine) =>
          routine.id === routineId ? { ...routine, ...changes } : routine,
        ),
      ),
    );
    const updating = api.updateRoutine(routineId, changes, todayString());
    sync(updating);
    return updating.then(
      () => undefined,
      () => undefined,
    );
  };

  const deleteRoutine = (routineId: Routine["id"]) => {
    setRoutines((prev) => prev.filter((routine) => routine.id !== routineId));
    sync(api.deleteRoutine(routineId));
  };

  return { routines, addRoutine, updateRoutine, deleteRoutine, refetch };
}
