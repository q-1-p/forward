import type { Routine } from "@task/domain";
import { formatFrequency, formatMinutes } from "../../../lib/format";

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
        <span>{routine.scheduledStartTime}</span>
        <span>見積{formatMinutes(routine.estimatedMinutes)}</span>
        <span>{formatFrequency(routine.frequency)}</span>
      </div>
    </button>
  );
}
