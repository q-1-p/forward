import { type DailySection, type Section, Task } from "@task/domain";
import { type FormEvent, useState } from "react";
import { formatMinutes, formatTime } from "../../../lib/format";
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
  onClose,
}: {
  task: Task;
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  onSave: (changes: {
    title: string;
    estimatedMinutes: number;
    dailySectionId: DailySection["id"];
  }) => void;
  onDelete: () => void;
  onToggleIrregular: (isIrregular: boolean) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(task.estimatedMinutes),
  );
  const [dailySectionId, setDailySectionId] = useState<DailySection["id"]>(
    task.dailySectionId,
  );

  const status = statusOf(task);
  const actualMinutes = Task.actualMinutes(task);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      title: title.trim(),
      estimatedMinutes: Number(estimatedMinutes) || 0,
      dailySectionId,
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

        <p className="task-detail-sheet__times">
          {formatTime(task.startedAt)}→{formatTime(task.finishedAt)} ・ 実績
          {formatMinutes(actualMinutes)}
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
