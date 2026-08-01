import { api, formatMinutes } from "@task/app-core";
import type { Routine, RoutineFrequency } from "@task/domain";
import { type FormEvent, useEffect, useState } from "react";
import { RoutineFrequencyPicker } from "./routine-frequency-picker";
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
      | "name"
      | "estimatedMinutes"
      | "scheduledStartTime"
      | "frequency"
      | "enabled"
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
  const [frequency, setFrequency] = useState<RoutineFrequency>(
    routine.frequency,
  );
  const [enabled, setEnabled] = useState(routine.enabled);
  const [stats, setStats] = useState<RoutineStats | null>(null);

  useEffect(() => {
    api.getRoutineStats(routine.id).then(setStats).catch(console.error);
  }, [routine.id]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
      enabled,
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

        <RoutineFrequencyPicker value={frequency} onChange={setFrequency} />

        <label className="routine-detail-sheet__field">
          <span>有効（オフの間はタスクを自動生成しない）</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
        </label>

        <button type="submit" className="routine-detail-sheet__submit">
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
