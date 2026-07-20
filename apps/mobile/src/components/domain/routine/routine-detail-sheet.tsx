import { type Routine, RoutineFrequency } from "@task/domain";
import { type FormEvent, useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { formatMinutes } from "../../../lib/format";
import { DayOfWeekPicker } from "../../base/day-of-week-picker";
import "./routine-detail-sheet.css";

type RoutineStats = {
  averageMinutes: number | null;
  irregularRate: number | null;
};

export function RoutineDetailSheet({
  routine,
  onSave,
  onDelete,
  onClose,
}: {
  routine: Routine;
  onSave: (
    changes: Pick<
      Routine,
      "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency"
    >,
  ) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(routine.name);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(routine.estimatedMinutes),
  );
  const [scheduledStartTime, setScheduledStartTime] = useState(
    routine.scheduledStartTime,
  );
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">(
    routine.frequency.type,
  );
  const [selectedDays, setSelectedDays] = useState<number[]>(
    routine.frequency.type === "weekly"
      ? [...routine.frequency.daysOfWeek]
      : [],
  );
  const [stats, setStats] = useState<RoutineStats | null>(null);

  useEffect(() => {
    api.getRoutineStats(routine.id).then(setStats).catch(console.error);
  }, [routine.id]);

  const canSubmit = frequencyType === "daily" || selectedDays.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const frequency =
      frequencyType === "daily"
        ? RoutineFrequency.daily()
        : RoutineFrequency.weekly(selectedDays);
    onSave({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
    });
    onClose();
  };

  const handleDelete = () => {
    if (!window.confirm("このルーチンを削除しますか？")) return;
    onDelete();
    onClose();
  };

  return (
    <div className="routine-detail-sheet__overlay">
      <button
        type="button"
        className="routine-detail-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="routine-detail-sheet" onSubmit={submit}>
        <div className="routine-detail-sheet__header">
          <input
            className="routine-detail-sheet__title"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="ルーチン名"
          />
          <button
            type="button"
            className="routine-detail-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <div className="routine-detail-sheet__stats">
          <span>平均実績 {formatMinutes(stats?.averageMinutes ?? null)}</span>
          <span>
            イレギュラー率{" "}
            {stats?.irregularRate == null
              ? "--"
              : `${Math.round(stats.irregularRate * 100)}%`}
          </span>
        </div>

        <label className="routine-detail-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
          />
        </label>

        <label className="routine-detail-sheet__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <div className="routine-detail-sheet__frequency-toggle">
          <button
            type="button"
            className={
              frequencyType === "daily"
                ? "routine-detail-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("daily")}
          >
            毎日
          </button>
          <button
            type="button"
            className={
              frequencyType === "weekly"
                ? "routine-detail-sheet__frequency-toggle--active"
                : ""
            }
            onClick={() => setFrequencyType("weekly")}
          >
            曜日指定
          </button>
        </div>

        {frequencyType === "weekly" && (
          <>
            <DayOfWeekPicker value={selectedDays} onChange={setSelectedDays} />
            {selectedDays.length === 0 && (
              <p className="routine-detail-sheet__hint">
                曜日を1つ以上選択してください
              </p>
            )}
          </>
        )}

        <button
          type="submit"
          className="routine-detail-sheet__submit"
          disabled={!canSubmit}
        >
          保存
        </button>
        <button
          type="button"
          className="routine-detail-sheet__delete"
          onClick={handleDelete}
        >
          削除
        </button>
      </form>
    </div>
  );
}
