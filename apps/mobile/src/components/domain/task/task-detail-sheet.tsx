import { DailySection, type Section, Task } from "@task/domain";
import { type FormEvent, useState } from "react";
import {
  combineDateAndTime,
  formatMinutes,
  todayString,
  toTimeInputValue,
} from "../../../lib/format";
import { statusOf } from "../../../lib/task-status";
import { TaskStatusIcon } from "./task-status-icon";
import "./task-detail-sheet.css";

export function TaskDetailSheet({
  task,
  sections,
  dailySections,
  onSave,
  onDelete,
  onToggleIrregular,
  onConvertToRoutine,
  onClose,
}: {
  task: Task;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  onSave: (changes: {
    title: string;
    estimatedMinutes: number;
    dailySectionId: DailySection["id"];
    startedAt: string | null;
    finishedAt: string | null;
  }) => void;
  onDelete: () => void;
  onToggleIrregular: (isIrregular: boolean) => void;
  onConvertToRoutine: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(task.estimatedMinutes),
  );
  const [dailySectionId, setDailySectionId] = useState<DailySection["id"]>(
    task.dailySectionId,
  );
  const [startedAtTime, setStartedAtTime] = useState(
    toTimeInputValue(task.startedAt),
  );
  const [finishedAtTime, setFinishedAtTime] = useState(
    toTimeInputValue(task.finishedAt),
  );

  const status = statusOf(task);
  const actualMinutes = Task.actualMinutes(task);

  const handleStartedAtChange = (value: string) => {
    setStartedAtTime(value);
    if (value === "") {
      setFinishedAtTime("");
      return;
    }
    const matched = DailySection.findForTime(dailySections, value);
    if (matched !== undefined) setDailySectionId(matched.id);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const baseDate =
      dailySections.find((ds) => ds.id === dailySectionId)?.date ??
      todayString();
    const startedAt =
      startedAtTime === "" ? null : combineDateAndTime(baseDate, startedAtTime);
    const finishedAt =
      finishedAtTime === ""
        ? null
        : combineDateAndTime(baseDate, finishedAtTime);
    if (startedAt !== null && finishedAt !== null && finishedAt <= startedAt) {
      window.alert("終了時刻は開始時刻より後にしてください");
      return;
    }
    onSave({
      title: title.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      dailySectionId,
      startedAt,
      finishedAt,
    });
    onClose();
  };

  const handleDelete = () => {
    if (!window.confirm("このタスクを削除しますか？")) return;
    onDelete();
    onClose();
  };

  return (
    <div className="task-detail-sheet__overlay">
      <button
        type="button"
        className="task-detail-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="task-detail-sheet" onSubmit={submit}>
        <div className="task-detail-sheet__header">
          <span className="task-detail-sheet__status">
            <TaskStatusIcon status={status} />
          </span>
          <input
            className="task-detail-sheet__title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="タスク名"
          />
          <button
            type="button"
            className="task-detail-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <label className="task-detail-sheet__field">
          <span>開始</span>
          <input
            type="time"
            value={startedAtTime}
            onChange={(event) => handleStartedAtChange(event.target.value)}
          />
        </label>

        <label className="task-detail-sheet__field">
          <span>終了</span>
          <input
            type="time"
            value={finishedAtTime}
            disabled={startedAtTime === ""}
            onChange={(event) => setFinishedAtTime(event.target.value)}
          />
        </label>

        <p className="task-detail-sheet__times">
          実績 {formatMinutes(actualMinutes)}
        </p>

        {task.routineId !== null && task.finishedAt !== null && (
          <label className="task-detail-sheet__field task-detail-sheet__field--checkbox">
            <input
              type="checkbox"
              checked={task.isIrregular === true}
              onChange={(event) => onToggleIrregular(event.target.checked)}
            />
            <span>イレギュラーとして記録</span>
          </label>
        )}

        <label className="task-detail-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
          />
        </label>

        <label className="task-detail-sheet__field">
          <span>セクション</span>
          <select
            value={dailySectionId}
            onChange={(event) =>
              setDailySectionId(event.target.value as DailySection["id"])
            }
          >
            {dailySections.map((dailySection) => {
              const section = sections.find(
                (s) => s.id === dailySection.sectionId,
              );
              return (
                <option key={dailySection.id} value={dailySection.id}>
                  {section?.name ?? dailySection.id}
                </option>
              );
            })}
          </select>
        </label>

        {task.routineId === null && (
          <button
            type="button"
            className="task-detail-sheet__convert-to-routine"
            onClick={onConvertToRoutine}
          >
            ルーチン化
          </button>
        )}

        <button type="submit" className="task-detail-sheet__submit">
          保存
        </button>
        <button
          type="button"
          className="task-detail-sheet__delete"
          onClick={handleDelete}
        >
          削除
        </button>
      </form>
    </div>
  );
}
