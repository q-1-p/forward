import { api, formatMinutes } from "@task/app-core";
import { type Routine, RoutineFrequency } from "@task/domain";
import { type FormEvent, useEffect, useState } from "react";
import { DayOfWeekPicker } from "../../base/day-of-week-picker";
import { Modal } from "../../base/modal";

type RoutineStats = {
  averageMinutes: number | null;
  irregularRate: number | null;
};

export type RoutineInput = Pick<
  Routine,
  "name" | "estimatedMinutes" | "scheduledStartTime" | "frequency"
>;

// routine 未指定なら追加、指定ありなら編集（保存・削除・実績の表示）
export function RoutineDialog({
  routine,
  title = routine === undefined ? "ルーチンを追加" : "ルーチンの詳細",
  initialName = "",
  initialEstimatedMinutes,
  onSave,
  onDelete,
  onClose,
}: {
  routine?: Routine;
  title?: string;
  initialName?: string;
  initialEstimatedMinutes?: number;
  onSave: (input: RoutineInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(routine?.name ?? initialName);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(routine?.estimatedMinutes ?? initialEstimatedMinutes ?? ""),
  );
  const [scheduledStartTime, setScheduledStartTime] = useState(
    routine?.scheduledStartTime ?? "07:00",
  );
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">(
    routine?.frequency.type ?? "daily",
  );
  const [selectedDays, setSelectedDays] = useState<number[]>(
    routine?.frequency.type === "weekly"
      ? [...routine.frequency.daysOfWeek]
      : [],
  );
  const [stats, setStats] = useState<RoutineStats | null>(null);

  const routineId = routine?.id;
  useEffect(() => {
    if (routineId === undefined) return;
    api.getRoutineStats(routineId).then(setStats).catch(console.error);
  }, [routineId]);

  const canSubmit = frequencyType === "daily" || selectedDays.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSave({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency:
        frequencyType === "daily"
          ? RoutineFrequency.daily()
          : RoutineFrequency.weekly(selectedDays),
    });
    onClose();
  };

  const handleDelete = () => {
    if (!window.confirm("このルーチンを削除しますか？")) return;
    onDelete?.();
    onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <input
          className="modal-form__name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ルーチン名"
        />

        {routine !== undefined && (
          <p className="modal-form__note">
            平均実績 {formatMinutes(stats?.averageMinutes ?? null)} ／
            イレギュラー率{" "}
            {stats?.irregularRate == null
              ? "--"
              : `${Math.round(stats.irregularRate * 100)}%`}
          </p>
        )}

        <label className="modal-form__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <label className="modal-form__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <div className="modal-form__toggle">
          <button
            type="button"
            aria-pressed={frequencyType === "daily"}
            onClick={() => setFrequencyType("daily")}
          >
            毎日
          </button>
          <button
            type="button"
            aria-pressed={frequencyType === "weekly"}
            onClick={() => setFrequencyType("weekly")}
          >
            曜日指定
          </button>
        </div>

        {frequencyType === "weekly" && (
          <>
            <DayOfWeekPicker value={selectedDays} onChange={setSelectedDays} />
            {selectedDays.length === 0 && (
              <p className="modal-form__hint">曜日を1つ以上選択してください</p>
            )}
          </>
        )}

        <div className="modal-form__actions">
          {onDelete !== undefined && (
            <button
              type="button"
              className="modal-form__button modal-form__button--danger"
              onClick={handleDelete}
            >
              削除
            </button>
          )}
          <button
            type="button"
            className="modal-form__button"
            onClick={onClose}
          >
            キャンセル
          </button>
          <button
            type="submit"
            className="modal-form__button modal-form__button--primary"
            disabled={!canSubmit}
          >
            {routine === undefined ? "追加" : "保存"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
