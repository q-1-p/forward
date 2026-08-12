import type { Routine, RoutineFrequency, Section } from "@task/domain";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

type RoutineChanges = {
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
  enabled: boolean;
};

// 開始予定時刻以前で最も遅い時刻のセクションを割り当てる（該当なしは先頭）
// 前提: sectionsはAPIが時刻昇順で返す
const sectionFor = (sections: readonly Section[], time: string) =>
  sections.findLast((s) => s.time <= time) ?? sections[0];

// APIの並び順（有効が先、次に開始予定時刻の昇順）をクライアントでも再現し、
// 有効/無効の切り替えや開始予定時刻の変更を再取得なしで画面に反映する
const inDisplayOrder = (routines: readonly Routine[]) =>
  [...routines].sort(
    (a, b) =>
      Number(b.enabled) - Number(a.enabled) ||
      a.scheduledStartTime.localeCompare(b.scheduledStartTime),
  );

export function useRoutines(sections: readonly Section[]) {
  const [routines, setRoutines] = useState<readonly Routine[]>([]);

  const refetch = useCallback(
    () => api.getRoutines().then(setRoutines).catch(console.error),
    [],
  );

  useEffect(() => {
    refetch();
  }, [refetch]);

  const sync = (promise: Promise<unknown>) => {
    promise.catch((error) => {
      console.error(error);
      refetch();
    });
  };

  // 作成後のルーチンを返す（タスク追加から無効ルーチンを作る動線で、そのidをタスクに紐付ける）
  const addRoutine = async (
    input: RoutineChanges,
  ): Promise<Routine | undefined> => {
    const section = sectionFor(sections, input.scheduledStartTime);
    if (section === undefined) return undefined;
    try {
      const routine = await api.createRoutine({
        sectionId: section.id,
        ...input,
      });
      setRoutines((prev) => inDisplayOrder([...prev, routine]));
      return routine;
    } catch (error) {
      console.error(error);
      return undefined;
    }
  };

  const updateRoutine = (routineId: Routine["id"], changes: RoutineChanges) => {
    const section = sectionFor(sections, changes.scheduledStartTime);
    const withSection =
      section === undefined ? changes : { sectionId: section.id, ...changes };
    setRoutines((prev) =>
      inDisplayOrder(
        prev.map((routine) =>
          routine.id === routineId ? { ...routine, ...withSection } : routine,
        ),
      ),
    );
    sync(api.updateRoutine(routineId, withSection));
  };

  const deleteRoutine = (routineId: Routine["id"]) => {
    setRoutines((prev) => prev.filter((routine) => routine.id !== routineId));
    sync(api.deleteRoutine(routineId));
  };

  return { routines, addRoutine, updateRoutine, deleteRoutine, refetch };
}
