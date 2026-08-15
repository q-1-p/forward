import { useTaskDraft } from "@task/app-core";
import type { DailySection, Routine, Section } from "@task/domain";
import { useEffect, useRef } from "react";
import { Modal } from "../../base/modal";
import { RoutineDialog, type RoutineInput } from "../routine/routine-dialog";
import "./task-add-dialog.css";

export function TaskAddDialog({
  sections,
  dailySections,
  onCreateRoutine,
  onSubmit,
  onClose,
}: {
  sections: readonly Section[];
  dailySections: readonly DailySection[];
  onCreateRoutine: (input: RoutineInput) => Promise<Routine | undefined>;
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
  const titleRef = useRef<HTMLInputElement>(null);

  // showModal() のフォーカスはヘッダーの閉じるボタンに当たるため、開いた直後に奪い返す
  // （Modal は子コンポーネントなので、この effect の時点で showModal() は済んでいる）
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <>
      <Modal title="タスクを追加" onClose={onClose}>
        <form className="modal-form" onSubmit={draft.submit}>
          <div className="task-add-dialog__title-wrap">
            <input
              ref={titleRef}
              className="modal-form__name"
              value={draft.title}
              onChange={(event) => draft.changeTitle(event.target.value)}
              onFocus={draft.openSuggestions}
              onBlur={draft.hideSuggestions}
              placeholder="タスク名"
            />
            {draft.suggestions.length > 0 && (
              <ul className="task-add-dialog__suggestions">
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
                      <span className="task-add-dialog__suggestion-title">
                        {suggestion.title}
                      </span>
                      {suggestion.routineId !== null && (
                        <span className="task-add-dialog__suggestion-badge">
                          ルーチン
                        </span>
                      )}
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
              value={draft.dailySectionId}
              onChange={(event) =>
                draft.setDailySectionId(
                  event.target.value as DailySection["id"],
                )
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
              value={draft.estimatedMinutes}
              onChange={(event) =>
                draft.setEstimatedMinutes(event.target.value)
              }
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

      {draft.routineDraft !== null && (
        <RoutineDialog
          title="ルーチンを作成（無効）"
          initialName={draft.routineDraft.title}
          initialEstimatedMinutes={draft.routineDraft.estimatedMinutes}
          initialEnabled={false}
          onSave={(input) => {
            void draft.createRoutine(input);
          }}
          onClose={draft.closeRoutineDraft}
        />
      )}
    </>
  );
}
