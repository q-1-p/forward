import { RoutineFrequency } from "@task/domain";
import { type FormEvent, useState } from "react";
import { RoutineFrequencyPicker } from "./routine-frequency-picker";
import "./routine-add-sheet.css";

export function RoutineAddSheet({
  initialName = "",
  initialEstimatedMinutes,
  onSubmit,
  onClose,
}: {
  initialName?: string;
  initialEstimatedMinutes?: number;
  onSubmit: (input: {
    name: string;
    estimatedMinutes: number;
    scheduledStartTime: string;
    frequency: RoutineFrequency;
  }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    initialEstimatedMinutes === undefined
      ? ""
      : String(initialEstimatedMinutes),
  );
  const [scheduledStartTime, setScheduledStartTime] = useState("07:00");
  const [frequency, setFrequency] = useState<RoutineFrequency>(
    RoutineFrequency.daily(),
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      name: name.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      scheduledStartTime,
      frequency,
    });
    onClose();
  };

  return (
    <div className="routine-add-sheet__overlay">
      <button
        type="button"
        className="routine-add-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="routine-add-sheet" onSubmit={submit}>
        <div className="routine-add-sheet__header">
          <span>ルーチンを追加</span>
          <button
            type="button"
            className="routine-add-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <input
          className="routine-add-sheet__title"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ルーチン名"
        />

        <label className="routine-add-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <label className="routine-add-sheet__field">
          <span>開始予定時刻</span>
          <input
            type="time"
            value={scheduledStartTime}
            onChange={(event) => setScheduledStartTime(event.target.value)}
          />
        </label>

        <RoutineFrequencyPicker value={frequency} onChange={setFrequency} />

        <button type="submit" className="routine-add-sheet__submit">
          追加
        </button>
      </form>
    </div>
  );
}
