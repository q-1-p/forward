import {
  combineDateAndTime,
  formatMinutes,
  statusOf,
  todayString,
  toTimeInputValue,
} from "@task/app-core";
import { DailySection, type Section, Task } from "@task/domain";
import { type FormEvent, useState } from "react";
import { TaskStatusIcon } from "./task-status-icon";
import "./task-detail-sheet.css";

export function TaskDetailSheet({
  task,
  sections,
  dailySections,
  previousFinishedAt,
  onSave,
  onDelete,
  onToggleIrregular,
  onConvertToRoutine,
  onClose,
}: {
  task: Task;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  // 直前に終わったタスクの終了時刻（ISO 8601）。開始時刻に流し込むために使う
  previousFinishedAt: string | null;
  onSave: (changes: {
    title: string;
    estimatedMinutes: number;
    dailySectionId: DailySection["id"];
    date: string;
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
  const [date, setDate] = useState(
    dailySections.find((ds) => ds.id === task.dailySectionId)?.date ??
      todayString(),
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
    // 実績時刻は入力中の日付に合わせる。日付を変えたら実績もその日へ連れていく
    const startedAt =
      startedAtTime === "" ? null : combineDateAndTime(date, startedAtTime);
    const finishedAt =
      finishedAtTime === "" ? null : combineDateAndTime(date, finishedAtTime);
    if (startedAt !== null && finishedAt !== null && finishedAt <= startedAt) {
      window.alert("終了時刻は開始時刻より後にしてください");
      return;
    }
    onSave({
      title: title.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      dailySectionId,
      date,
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
          <span className="task-detail-sheet__controls">
            {/* 記録の切れ目を埋める用。前のタスクが終わった時刻をそのまま入れる */}
            {previousFinishedAt !== null && (
              <button
                type="button"
                className="task-detail-sheet__fill-time"
                onClick={() =>
                  handleStartedAtChange(toTimeInputValue(previousFinishedAt))
                }
              >
                前タスクの終了時刻
              </button>
            )}
            <input
              type="time"
              value={startedAtTime}
              onChange={(event) => handleStartedAtChange(event.target.value)}
            />
          </span>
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
          <span>日付</span>
          <input
            type="date"
            value={date}
            onChange={(event) => {
              if (event.target.value !== "") setDate(event.target.value);
            }}
          />
        </label>

        {/* 選べるのは表示中の日付のセクション。別の日へ移すときは、
            同じ名前のセクションへの割り当てをAPI側が引き受ける */}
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
