import type { TaskSuggestion } from "@task/api-client";
import { toTimeInputValue, useTaskSuggestions } from "@task/app-core";
import { DailySection, type Routine, type Section } from "@task/domain";
import { type FormEvent, useEffect, useRef, useState } from "react";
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
  const [routineId, setRoutineId] = useState<Routine["id"] | null>(null);
  const [draft, setDraft] = useState<TaskSuggestion | null>(null);
  const suggestions = useTaskSuggestions(title);
  const titleRef = useRef<HTMLInputElement>(null);

  // showModal() のフォーカスはヘッダーの閉じるボタンに当たるため、開いた直後に奪い返す
  // （Modal は子コンポーネントなので、この effect の時点で showModal() は済んでいる）
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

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

  const createRoutine = async (input: RoutineInput) => {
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
    <>
      <Modal title="タスクを追加" onClose={onClose}>
        <form className="modal-form" onSubmit={submit}>
          <div className="task-add-dialog__title-wrap">
            <input
              ref={titleRef}
              className="modal-form__name"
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
              <ul className="task-add-dialog__suggestions">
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

      {draft !== null && (
        <RoutineDialog
          title="ルーチンを作成（無効）"
          initialName={draft.title}
          initialEstimatedMinutes={draft.estimatedMinutes}
          initialEnabled={false}
          onSave={(input) => {
            void createRoutine(input);
          }}
          onClose={() => setDraft(null)}
        />
      )}
    </>
  );
}
