import {
  combineDateAndTime,
  formatMinutes,
  statusOf,
  todayString,
  toTimeInputValue,
} from "@task/app-core";
import { DailySection, type Section, Task } from "@task/domain";
import { type FormEvent, useState } from "react";
import { Modal } from "../../base/modal";
import { TaskStatusIcon } from "./task-status-icon";
import "./task-detail-dialog.css";

export function TaskDetailDialog({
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

  // 開始時刻を変えたら、その時刻が属するセクションへ自動で移す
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
    <Modal title="タスクの詳細" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="task-detail-dialog__name-row">
          <span className={`task-detail-dialog__status--${status}`}>
            <TaskStatusIcon status={status} />
          </span>
          <input
            className="modal-form__name"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="タスク名"
          />
        </div>

        <label className="modal-form__field">
          <span>開始</span>
          <input
            type="time"
            value={startedAtTime}
            onChange={(event) => handleStartedAtChange(event.target.value)}
          />
        </label>

        <label className="modal-form__field">
          <span>終了</span>
          <input
            type="time"
            value={finishedAtTime}
            disabled={startedAtTime === ""}
            onChange={(event) => setFinishedAtTime(event.target.value)}
          />
        </label>

        <label className="modal-form__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
          />
        </label>

        <label className="modal-form__field">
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

        <p className="modal-form__note">実績 {formatMinutes(actualMinutes)}</p>

        {task.routineId !== null && task.finishedAt !== null && (
          <label className="modal-form__field modal-form__field--checkbox">
            <input
              type="checkbox"
              checked={task.isIrregular === true}
              onChange={(event) => onToggleIrregular(event.target.checked)}
            />
            <span>イレギュラーとして記録</span>
          </label>
        )}

        {task.routineId === null && (
          <button
            type="button"
            className="modal-form__button"
            onClick={onConvertToRoutine}
          >
            ルーチン化
          </button>
        )}

        <div className="modal-form__actions">
          <button
            type="button"
            className="modal-form__button modal-form__button--danger"
            onClick={handleDelete}
          >
            削除
          </button>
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
          >
            保存
          </button>
        </div>
      </form>
    </Modal>
  );
}
