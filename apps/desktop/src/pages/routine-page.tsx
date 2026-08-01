import { formatFrequency } from "@task/app-core";
import type { Routine } from "@task/domain";
import "./routine-page.css";

export function RoutinePage({
  routines,
  onAddRoutine,
  onOpenRoutine,
}: {
  routines: readonly Routine[];
  onAddRoutine: () => void;
  onOpenRoutine: (routineId: Routine["id"]) => void;
}) {
  return (
    <main>
      <header className="page-header">
        <p className="page-header__title">ルーチン</p>
        <span className="page-header__spacer" />
        <button
          type="button"
          className="page-header__button page-header__button--primary"
          onClick={onAddRoutine}
        >
          ルーチンを追加
        </button>
      </header>

      {routines.length === 0 ? (
        <p className="page-empty">ルーチンがありません</p>
      ) : (
        <div className="data-table routine-page__table">
          <div className="data-table__head">
            <span>ルーチン名</span>
            <span>開始予定</span>
            <span>見積(分)</span>
            <span>頻度</span>
          </div>
          {routines.map((routine) => (
            <button
              key={routine.id}
              type="button"
              className="data-table__row"
              onClick={() => onOpenRoutine(routine.id)}
            >
              <span className="routine-page__name">
                {routine.name}
                {!routine.enabled && (
                  <span className="routine-page__disabled">無効</span>
                )}
              </span>
              <span className="data-table__cell--numeric data-table__cell--muted">
                {routine.scheduledStartTime}
              </span>
              <span className="data-table__cell--numeric data-table__cell--muted">
                {routine.estimatedMinutes}
              </span>
              <span className="data-table__cell--muted">
                {formatFrequency(routine.frequency)}
              </span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
