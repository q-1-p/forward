import type { Routine } from "@task/domain";
import { RoutineRow } from "../components/domain/routine/routine-row";
import "./routine-page.css";

export function RoutinePage({
  routines,
  onOpenRoutine,
}: {
  routines: readonly Routine[];
  onOpenRoutine: (routineId: Routine["id"]) => void;
}) {
  if (routines.length === 0) {
    return (
      <main className="routine-page">
        <p className="routine-page__empty">ルーチンがありません</p>
      </main>
    );
  }

  return (
    <main className="routine-page">
      <div className="routine-page__list">
        {routines.map((routine) => (
          <RoutineRow
            key={routine.id}
            routine={routine}
            onOpenDetail={() => onOpenRoutine(routine.id)}
          />
        ))}
      </div>
    </main>
  );
}
