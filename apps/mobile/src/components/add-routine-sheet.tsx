import { RoutineFrequency } from "@task/domain";
import { type FormEvent, useState } from "react";
import { DayOfWeekPicker } from "./day-of-week-picker";
import "./add-routine-sheet.css";

export function AddRoutineSheet({
  onSubmit,
  onClose,
}: {
  onSubmit: (input: {
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
  }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [scheduledStartTime, setScheduledStartTime] = useState("07:00");
  const [frequencyType, setFrequencyType] = useState<"daily" | "weekly">(
    "daily",
  );
  const [selectedDays, setSelectedDays] = useState<number[]>([]);

  const canSubmit = frequencyType === "daily" || selectedDays.length > 0;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    const frequency =
      frequencyType === "daily"
        ? RoutineFrequency.daily()
        : RoutineFrequency.weekly(selectedDays);
    onSubmit({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
    });
    onClose();
  };

  return (
    <div className="add-routine-sheet__overlay">
      <button
        type="button"
        className="add-routine-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="add-routine-sheet" onSubmit={submit}>
        <div className="add-routine-sheet__header">
          <span>ルーチンを追加</span>
          <button
            type="button"
            className="add-routine-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <input
          className="add-routine-sheet__title"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ルーチン名"
        />

        <label className="add-routine-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <label className="add-routine-sheet__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <div className="add-routine-sheet__frequency-toggle">
          <button
            type="button"
            className={
              frequencyType === "daily"
                ? "add-routine-sheet__frequency-toggle--active"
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
                ? "add-routine-sheet__frequency-toggle--active"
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
              <p className="add-routine-sheet__hint">
                曜日を1つ以上選択してください
              </p>
            )}
          </>
        )}

        <button
          type="submit"
          className="add-routine-sheet__submit"
          disabled={!canSubmit}
        >
          追加
        </button>
      </form>
    </div>
  );
}
