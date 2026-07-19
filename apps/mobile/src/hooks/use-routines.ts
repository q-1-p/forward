import { Routine, type RoutineFrequency } from "@task/domain";
import { useState } from "react";
import { initialRoutines } from "../mock-data";

export function useRoutines() {
  const [routines, setRoutines] = useState<readonly Routine[]>(initialRoutines);

  const addRoutine = (input: {
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
  }) => {
    setRoutines((prev) => [...prev, Routine.create(input)]);
  };

  const updateRoutine = (
    routineId: Routine["id"],
    changes: Pick<
      Routine,
      "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency"
    >,
  ) => {
    setRoutines((prev) =>
      prev.map((routine) =>
        routine.id === routineId ? { ...routine, ...changes } : routine,
      ),
    );
  };

  const deleteRoutine = (routineId: Routine["id"]) => {
    setRoutines((prev) => prev.filter((routine) => routine.id !== routineId));
  };

  return { routines, addRoutine, updateRoutine, deleteRoutine };
}
