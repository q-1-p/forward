import type { TaskSuggestion } from "@task/api-client";
import type { DailySection, Section } from "@task/domain";
import { type FormEvent, useState } from "react";
import { useTaskSuggestions } from "../../../hooks/use-task-suggestions";
import "./task-add-sheet.css";

export function TaskAddSheet({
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
  const suggestions = useTaskSuggestions(title);

  // datalistは値一致しか通知できないため、選ばれたタイトルから元タスクを引いて他項目を補完する
  const applyTitle = (value: string) => {
    setTitle(value);
    const suggestion = suggestions.find(
      (s: TaskSuggestion) => s.title === value,
    );
    if (suggestion === undefined) return;
    setEstimatedMinutes(String(suggestion.estimatedMinutes));
    const matched = dailySections.find(
      (ds) => ds.sectionId === suggestion.sectionId,
    );
    if (matched !== undefined) setDailySectionId(matched.id);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(dailySectionId, title.trim(), Number(estimatedMinutes) || 0);
    onClose();
  };

  return (
    <div className="task-add-sheet__overlay">
      <button
        type="button"
        className="task-add-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="task-add-sheet" onSubmit={submit}>
        <div className="task-add-sheet__header">
          <span>タスクを追加</span>
          <button
            type="button"
            className="task-add-sheet__close"
            onClick={onClose}
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        <input
          className="task-add-sheet__title"
          value={title}
          onChange={(event) => applyTitle(event.target.value)}
          placeholder="タスク名"
          list="task-add-sheet-title-suggestions"
        />
        <datalist id="task-add-sheet-title-suggestions">
          {suggestions.map((suggestion) => (
            <option key={suggestion.title} value={suggestion.title} />
          ))}
        </datalist>

        <label className="task-add-sheet__field">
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

        <label className="task-add-sheet__field">
          <span>見積(分)</span>
          <input
            type="number"
            min="0"
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <button type="submit" className="task-add-sheet__submit">
          追加
        </button>
      </form>
    </div>
  );
}
