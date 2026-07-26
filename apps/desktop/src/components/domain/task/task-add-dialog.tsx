import type { TaskSuggestion } from "@task/api-client";
import { toTimeInputValue, useTaskSuggestions } from "@task/app-core";
import { DailySection, type Section } from "@task/domain";
import { type FormEvent, useState } from "react";
import { Modal } from "../../base/modal";
import "./task-add-dialog.css";

export function TaskAddDialog({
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
    (
      DailySection.findForTime(
        dailySections,
        toTimeInputValue(new Date().toISOString()),
      ) ?? dailySections[0]
    )?.id,
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestions = useTaskSuggestions(title);

  const applySuggestion = (suggestion: TaskSuggestion) => {
    setTitle(suggestion.title);
    setEstimatedMinutes(String(suggestion.estimatedMinutes));
    const matched = dailySections.find(
      (ds) => ds.sectionId === suggestion.sectionId,
    );
    if (matched !== undefined) setDailySectionId(matched.id);
    setShowSuggestions(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(dailySectionId, title.trim(), Number(estimatedMinutes) || 0);
    onClose();
  };

  return (
    <Modal title="タスクを追加" onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="task-add-dialog__title-wrap">
          {/* showModal() が最初のフォーカス可能要素（この入力）へ自動でフォーカスする */}
          <input
            className="modal-form__name"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setShowSuggestions(false)}
            placeholder="タスク名"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="task-add-dialog__suggestions">
              {suggestions.map((suggestion) => (
                <li key={suggestion.title}>
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      applySuggestion(suggestion);
                    }}
                  >
                    <span>{suggestion.title}</span>
                    <span className="task-add-dialog__suggestion-minutes">
                      {suggestion.estimatedMinutes}分
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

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

        <div className="modal-form__actions">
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
            追加
          </button>
        </div>
      </form>
    </Modal>
  );
}
