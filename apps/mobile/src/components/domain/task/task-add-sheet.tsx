import type { RoutineInput } from "@task/api-client";
import { useTaskDraft } from "@task/app-core";
import type { DailySection, Routine, Section } from "@task/domain";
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
  const draft = useTaskDraft({
    dailySections,
    onCreateRoutine,
    onSubmit,
    onClose,
  });

  return (
    <div className="task-add-sheet__overlay">
      <button
        type="button"
        className="task-add-sheet__backdrop"
        onClick={onClose}
        aria-label="閉じる"
      />
      <form className="task-add-sheet" onSubmit={draft.submit}>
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
            value={draft.title}
            onChange={(event) => draft.changeTitle(event.target.value)}
            onFocus={draft.openSuggestions}
            onBlur={draft.hideSuggestions}
            placeholder="タスク名"
          />
          {draft.suggestions.length > 0 && (
            <ul className="task-add-sheet__suggestions">
              {draft.suggestions.map((suggestion) => (
                <li
                  key={`${suggestion.routineId ?? "task"}:${suggestion.title}`}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      draft.applySuggestion(suggestion);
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
            value={draft.dailySectionId}
            onChange={(event) =>
              draft.setDailySectionId(event.target.value as DailySection["id"])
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
            value={draft.estimatedMinutes}
            onChange={(event) => draft.setEstimatedMinutes(event.target.value)}
            placeholder="0"
          />
        </label>

        <button type="submit" className="task-add-sheet__submit">
          追加
        </button>
      </form>

      {draft.routineDraft !== null && (
        <RoutineAddSheet
          title="ルーチンを作成（無効）"
          initialName={draft.routineDraft.title}
          initialEstimatedMinutes={draft.routineDraft.estimatedMinutes}
          initialEnabled={false}
          onSubmit={(input) => {
            void draft.createRoutine(input);
          }}
          onClose={draft.closeRoutineDraft}
        />
      )}
    </div>
  );
}
