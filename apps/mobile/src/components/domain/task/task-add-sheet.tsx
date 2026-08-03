import type { RoutineInput, TaskSuggestion } from "@task/api-client";
import { toTimeInputValue, useTaskSuggestions } from "@task/app-core";
import type { Routine, Section } from "@task/domain";
import { DailySection } from "@task/domain";
import { type FormEvent, useState } from "react";
import { RoutineAddSheet } from "../routine/routine-add-sheet";
import "./task-add-sheet.css";

export function TaskAddSheet({
  sections,
  dailySections,
  onCreateRoutine,
  onSubmit,
  onClose,
}: {
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  onCreateRoutine: (
    input: Omit<RoutineInput, "sectionId">,
  ) => Promise<Routine | undefined>;
  onSubmit: (
    dailySectionId: DailySection["id"],
    title: string,
    estimatedMinutes: number,
    routineId: Routine["id"] | null,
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
    ).id,
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [routineId, setRoutineId] = useState<Routine["id"] | null>(null);
  const [draft, setDraft] = useState<TaskSuggestion | null>(null);
  const suggestions = useTaskSuggestions(title);

  const applySuggestion = (suggestion: TaskSuggestion) => {
    setTitle(suggestion.title);
    setEstimatedMinutes(String(suggestion.estimatedMinutes));
    const matched = dailySections.find(
      (ds) => ds.sectionId === suggestion.sectionId,
    );
    if (matched !== undefined) setDailySectionId(matched.id);
    setShowSuggestions(false);
    // 過去タスク由来なら、実績を溜める器として無効ルーチンを先に作ってから紐付ける
    if (suggestion.routineId === null) setDraft(suggestion);
    else setRoutineId(suggestion.routineId);
  };

  const createRoutine = async (input: Omit<RoutineInput, "sectionId">) => {
    const routine = await onCreateRoutine(input);
    if (routine === undefined) return;
    setRoutineId(routine.id);
    setTitle(routine.name);
    setEstimatedMinutes(String(routine.estimatedMinutes));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(
      dailySectionId,
      title.trim(),
      Number(estimatedMinutes) || 0,
      routineId,
    );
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

        <div className="task-add-sheet__title-wrap">
          <input
            className="task-add-sheet__title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setShowSuggestions(true);
              // 手入力で候補から離れたらルーチンの紐付けも外す
              setRoutineId(null);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setShowSuggestions(false)}
            placeholder="タスク名"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="task-add-sheet__suggestions">
              {suggestions.map((suggestion) => (
                <li
                  key={`${suggestion.routineId ?? "task"}:${suggestion.title}`}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      applySuggestion(suggestion);
                    }}
                  >
                    <span className="task-add-sheet__suggestion-title">
                      {suggestion.title}
                    </span>
                    {suggestion.routineId !== null && (
                      <span className="task-add-sheet__suggestion-badge">
                        ルーチン
                      </span>
                    )}
                    <span className="task-add-sheet__suggestion-minutes">
                      {suggestion.estimatedMinutes}分
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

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

      {draft !== null && (
        <RoutineAddSheet
          title="ルーチンを作成（無効）"
          initialName={draft.title}
          initialEstimatedMinutes={draft.estimatedMinutes}
          initialEnabled={false}
          onSubmit={(input) => {
            void createRoutine(input);
          }}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  );
}
