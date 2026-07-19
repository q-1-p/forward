import type { Routine, RoutineFrequency, Section } from "@task/domain";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";

type RoutineChanges = {
  name: string;
  estimatedMinutes: number;
  scheduledStartTime: string;
  frequency: RoutineFrequency;
};

// 開始予定時刻が収まるセクションを割り当てる（範囲外は先頭セクション）
const sectionFor = (sections: readonly Section[], time: string) =>
  sections.find((s) => s.timeRange.start <= time && time < s.timeRange.end) ??
  sections[0];

export function useRoutines(sections: readonly Section[]) {
  const [routines, setRoutines] = useState<readonly Routine[]>([]);

  const refetch = useCallback(() => {
    api.getRoutines().then(setRoutines).catch(console.error);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const sync = (promise: Promise<unknown>) => {
    promise.catch((error) => {
      console.error(error);
      refetch();
    });
  };

  const addRoutine = (input: RoutineChanges) => {
    const section = sectionFor(sections, input.scheduledStartTime);
    if (section === undefined) return;
    api
      .createRoutine({ sectionId: section.id, ...input })
      .then((routine) => setRoutines((prev) => [...prev, routine]))
      .catch(console.error);
  };

  const updateRoutine = (routineId: Routine["id"], changes: RoutineChanges) => {
    const section = sectionFor(sections, changes.scheduledStartTime);
    const withSection =
      section === undefined ? changes : { sectionId: section.id, ...changes };
    setRoutines((prev) =>
      prev.map((routine) =>
        routine.id === routineId ? { ...routine, ...withSection } : routine,
      ),
    );
    sync(api.updateRoutine(routineId, withSection));
  };

  const deleteRoutine = (routineId: Routine["id"]) => {
    setRoutines((prev) => prev.filter((routine) => routine.id !== routineId));
    sync(api.deleteRoutine(routineId));
  };

  return { routines, addRoutine, updateRoutine, deleteRoutine };
}
