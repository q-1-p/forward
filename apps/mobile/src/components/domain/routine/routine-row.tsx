import { formatFrequency, formatMinutes } from "@task/app-core";
import type { Routine } from "@task/domain";

export function RoutineRow({
  routine,
  onOpenDetail,
}: {
  routine: Routine;
  onOpenDetail: () => void;
}) {
  return (
    <button type="button" className="routine-row" onClick={onOpenDetail}>
      <p className="routine-row__title">{routine.name}</p>
      <div className="routine-row__meta">
        {!routine.enabled && (
          <span className="routine-row__disabled">無効</span>
        )}
        <span>{routine.scheduledStartTime}</span>
        <span>見積{formatMinutes(routine.estimatedMinutes)}</span>
        <span>{formatFrequency(routine.frequency)}</span>
      </div>
    </button>
  );
}
