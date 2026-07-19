import type { DailySection, Section } from "@task/domain";
import { type FormEvent, useState } from "react";
import "./add-task-sheet.css";

export function AddTaskSheet({
  sections,
  dailySections,
  onSubmit,
  onClose,
}: {
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  onSubmit: (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
  ) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [dailySectionId, setDailySectionId] = useState<DailySection["id"]>(
    dailySections[0].id,
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(dailySectionId, title.trim(), Number(estimatedMinutes) || 0);
    onClose();
  };

  return (
    <div className="add-task-sheet__overlay">
      <button
        type="button"
        className="add-task-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="add-task-sheet" onSubmit={submit}>
        <div className="add-task-sheet__header">
          <span>タスクを追加</span>
          <button
            type="button"
            className="add-task-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <input
          className="add-task-sheet__title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="タスク名"
        />

        <label className="add-task-sheet__field">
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

        <label className="add-task-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <button type="submit" className="add-task-sheet__submit">
          追加
        </button>
      </form>
    </div>
  );
}
